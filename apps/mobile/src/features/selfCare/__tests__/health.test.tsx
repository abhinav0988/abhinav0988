import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { api } from '@/core/api/client';
import { renderScreen } from '@/test/render';
import { HealthVitals } from '../health/HealthScreens';
jest.mock('@/core/api/client',()=>({...jest.requireActual('@/core/api/client'),api:{get:jest.fn(),post:jest.fn(),patch:jest.fn()}}));
const params=jest.requireMock('expo-router').useLocalSearchParams;
const router=jest.requireMock('expo-router').useRouter();
beforeEach(()=>{jest.clearAllMocks();router.canGoBack.mockReturnValue(true);params.mockReturnValue({});(api.post as jest.Mock).mockResolvedValue({id:'health-vitals'});});
it('requires measurements, keeps paired BP while switching tabs, and saves units through the canonical contract',async()=>{
 await renderScreen(<HealthVitals/>);
 await fireEvent.press(screen.getByText('Save Vitals'));
 expect(await screen.findByText('Enter at least one measurement')).toBeTruthy();expect(api.post).not.toHaveBeenCalled();
 await fireEvent.changeText(screen.getByLabelText('Systolic (mmHg)'),'118');
 await fireEvent.press(screen.getByText('Save Vitals'));
 expect(await screen.findByText('Enter both systolic and diastolic blood pressure')).toBeTruthy();
 await fireEvent.changeText(screen.getByLabelText('Diastolic (mmHg)'),'78');
 await fireEvent.press(screen.getByText('Weight'));
 await fireEvent.changeText(screen.getByLabelText('Weight (kg)'),'67.9');
 await fireEvent.press(screen.getByText('Save Vitals'));
 await waitFor(()=>expect(api.post).toHaveBeenCalledWith('/self-care/records',expect.objectContaining({operationId:expect.any(String),input:expect.objectContaining({module:'health',kind:'log',details:{systolic:118,diastolic:78,weight:67.9}})})));
});

it('returns a deep-linked vitals form to Health when there is no previous screen',async()=>{
 router.canGoBack.mockReturnValue(false);
 await renderScreen(<HealthVitals/>);
 await fireEvent.press(screen.getByText('Weight'));
 await fireEvent.changeText(screen.getByLabelText('Weight (kg)'),'68.5');
 await fireEvent.press(screen.getByText('Save Vitals'));
 await waitFor(()=>expect(router.replace).toHaveBeenCalledWith('/self-care/health'));
 expect(router.back).not.toHaveBeenCalled();
});
