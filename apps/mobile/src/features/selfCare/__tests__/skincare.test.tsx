import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { api } from '@/core/api/client';
import { renderScreen } from '@/test/render';
import { SkincareDashboard, SkincareForm, SkincareRoutine, SkincareLog, SkincareProgress, SkincarePhotos } from '../skincare/SkincareScreens';
import { base, careToday } from '../modules/careHelpers';
import type { CareEntry } from '@progressstack/shared';
jest.mock('@/core/api/client',()=>({...jest.requireActual('@/core/api/client'),api:{get:jest.fn(),post:jest.fn(),patch:jest.fn(),put:jest.fn(),del:jest.fn(),upload:jest.fn()}}));
jest.mock('@/core/api/queryClient',()=>({queryClient:{clear:jest.fn(),invalidateQueries:jest.fn()}}));
const get=api.get as jest.Mock,post=api.post as jest.Mock,patch=api.patch as jest.Mock;
const product={...base('skincare','item'),id:'skin-p',userId:'qa',createdAt:1,updatedAt:123,title:'Recorded cleanser',details:{skincareKind:'Product',category:'Cleanser',brand:'Own product'}} as CareEntry;
const routine={...base('skincare'),id:'skin-r',userId:'qa',title:'Morning routine',createdAt:1,updatedAt:456,status:'planned',details:{skincareKind:'Routine',routine:'Morning',routineSteps:JSON.stringify([{productId:'skin-p',quantity:'As directed',completed:false}])}} as CareEntry;
beforeEach(()=>{jest.clearAllMocks();jest.requireMock('expo-router').useLocalSearchParams.mockReturnValue({});get.mockImplementation((_path:string,q:{kind?:string})=>Promise.resolve({items:q?.kind==='item'?[product]:[routine],total:1,page:1}));post.mockResolvedValue({...routine,status:'completed'});patch.mockResolvedValue({...routine,updatedAt:457});});
it('shows real routine progress without a fabricated skin rating',async()=>{await renderScreen(<SkincareDashboard/>);expect(await screen.findByText('0 / 1')).toBeTruthy();expect(screen.getByText('Not rated')).toBeTruthy();});
it('toggles the exact routine step with captured version and one atomic patch',async()=>{await renderScreen(<SkincareRoutine/>);await fireEvent.press(await screen.findByLabelText('Complete step 1'));await waitFor(()=>expect(patch).toHaveBeenCalledWith('/self-care/entries/skin-r',expect.objectContaining({version:456,status:'completed',details:expect.objectContaining({routineSteps:JSON.stringify([{productId:'skin-p',quantity:'As directed',completed:true}])})})));});
it('saves selected product usage via idempotent records contract',async()=>{jest.requireMock('expo-router').useLocalSearchParams.mockReturnValue({productId:'skin-p'});await renderScreen(<SkincareLog/>);await fireEvent.press(await screen.findByText('Save Usage'));await waitFor(()=>expect(post).toHaveBeenCalledWith('/self-care/records',expect.objectContaining({input:expect.objectContaining({parentId:'skin-p',date:careToday(),details:{skincareKind:'Usage',routine:'Morning'}})})));});
it('keeps empty progress honest and renders no automatic clinical score',async()=>{await renderScreen(<SkincareProgress/>);expect(await screen.findByText('No measurements recorded in this period.')).toBeTruthy();expect(screen.getAllByText('Not rated')).toHaveLength(5);});
it('does not show product attachments as progress photographs',async()=>{await renderScreen(<SkincarePhotos/>);expect(await screen.findByText('No photos in this view. Your own uploads appear here, newest first.')).toBeTruthy();});

function CachedSkinEditor(){const client=useQueryClient(),[ready,setReady]=useState(false);useEffect(()=>{client.setQueryDefaults(['self-care','entry','skin-p'],{staleTime:Infinity});client.setQueryData(['self-care','entry','skin-p'],{...product,title:'Old cached title'});setReady(true);},[client]);return ready?<SkincareForm/>:null;}
it('waits for a fresh product snapshot when reopening a cached editor',async()=>{jest.requireMock('expo-router').useLocalSearchParams.mockReturnValue({id:'skin-p'});get.mockImplementation((path:string,q:{kind?:string})=>Promise.resolve(path.endsWith('/skin-p')?{...product,title:'Current server title',updatedAt:789}:{items:q?.kind==='item'?[product]:[],total:1,page:1}));await renderScreen(<CachedSkinEditor/>);expect(await screen.findByDisplayValue('Current server title')).toBeTruthy();expect(screen.queryByDisplayValue('Old cached title')).toBeNull();});
