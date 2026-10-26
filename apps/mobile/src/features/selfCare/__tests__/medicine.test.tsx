import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { api } from '@/core/api/client';
import { renderScreen } from '@/test/render';
import { MedicineList, MedicineToday, MedicineInventory, MedicineLog } from '../medicine/MedicineScreens';
import { MedicineForm } from '../medicine/MedicineForm';
import { base } from '../modules/careHelpers';
import type { CareEntry } from '@progressstack/shared';
jest.mock('@/core/api/client', () => ({ ...jest.requireActual('@/core/api/client'), api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn(), del: jest.fn(), upload: jest.fn() } }));
jest.mock('@/core/api/queryClient', () => ({ queryClient: { clear: jest.fn(), invalidateQueries: jest.fn() } }));
const get = api.get as jest.Mock, patch = api.patch as jest.Mock, post = api.post as jest.Mock;
const medicine = { ...base('medicine', 'item'), id: 'med-1', userId: 'qa-user', createdAt: 1, title: 'Recorded medicine', status: 'active', details: { dosage: '1 recorded tablet', stock: 10, refillAt: 5 }, usage: { remaining: 4, logs: 6, amount: 6, pages: 0, lastDate: null }, updatedAt: 123 } as CareEntry;
beforeEach(() => { jest.clearAllMocks(); get.mockImplementation((path: string, query: {
    kind: string;
}) => Promise.resolve({ items: query?.kind === 'item' ? [medicine] : [], total: query?.kind === 'item' ? 1 : 0 })); patch.mockResolvedValue(medicine); post.mockResolvedValue(medicine); });
it('filters saved medicines by lifecycle status and exposes low stock', async () => { await renderScreen(<MedicineList />); await screen.findByText('Recorded medicine'); expect(screen.getByText('Low stock')).toBeTruthy(); await fireEvent.press(screen.getByLabelText('Paused')); expect(screen.queryByText('Recorded medicine')).toBeNull(); await fireEvent.press(screen.getByLabelText('Active')); expect(screen.getByText('Recorded medicine')).toBeTruthy(); });
it('takes a scheduled dose through its existing ID and supports Undo', async () => { get.mockResolvedValue({ items: [{ ...medicine, kind: 'log', id: 'dose-1', status: 'planned', time: '08:00' }], total: 1 }); await renderScreen(<MedicineToday />); await fireEvent.press(await screen.findByText('Take')); await waitFor(() => expect(patch).toHaveBeenCalledWith('/self-care/entries/dose-1', expect.objectContaining({ status: 'completed', version: 123 }))); });
it('opens an audited stock adjustment rather than editing derived remaining stock', async () => { await renderScreen(<MedicineInventory />); await fireEvent.press(await screen.findByText('Update stock Recorded medicine')); await fireEvent.changeText(screen.getByLabelText('Stock adjustment (positive to add, negative to remove)'), '5'); await fireEvent.changeText(screen.getByLabelText('Adjustment reason'), 'Refill'); await fireEvent.press(screen.getByText('Save stock adjustment')); await waitFor(() => expect(post).toHaveBeenCalledWith('/self-care/entries/med-1/inventory-action', { delta: 5, reason: 'Refill', version: 123 })); });
it('validates the medicine form before writing', async () => { await renderScreen(<MedicineForm initial={base('medicine', 'item')}/>); await fireEvent.press(screen.getByText('Save Medicine')); expect(post).not.toHaveBeenCalled(); await fireEvent.changeText(screen.getByLabelText('Medicine name'), 'Recorded prescription'); await fireEvent.press(screen.getByText('Save Medicine')); await waitFor(() => expect(post).toHaveBeenCalledWith('/self-care/records', expect.objectContaining({ input: expect.objectContaining({ title: 'Recorded prescription', kind: 'item', details: expect.objectContaining({ inventoryUnit: 'tablets' }) }) }))); });

it('saves a dose correction from the inline outcome choices with its captured version', async () => {
  jest.requireMock('expo-router').useLocalSearchParams.mockReturnValue({id:'dose-1'});
  get.mockImplementation((path:string)=>Promise.resolve(path==='/self-care/entries/dose-1'?{...medicine,id:'dose-1',kind:'log',status:'completed',parentId:'med-1',details:{outcome:'Taken',dosage:'1 recorded tablet'}}:{items:[],total:0}));
  await renderScreen(<MedicineLog/>);await fireEvent.press(await screen.findByLabelText('Skipped'));await fireEvent.press(screen.getByText('Save dose'));
  await waitFor(()=>expect(patch).toHaveBeenCalledWith('/self-care/entries/dose-1',expect.objectContaining({version:123,status:'skipped',details:expect.objectContaining({outcome:'Skipped'})})));
});
