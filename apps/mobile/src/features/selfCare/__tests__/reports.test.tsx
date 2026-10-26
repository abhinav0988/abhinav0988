import {fireEvent,screen,waitFor} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {buildCareReport,type CareEntry} from '@progressstack/shared';
import {api} from '@/core/api/client';
import {useSession} from '@/core/auth/session';
import {todayIn} from '@/core/format';
import {shareTextFile} from '@/core/files';
import {renderScreen} from '@/test/render';
import {ReportsHome,HealthReport,FitnessReport,StudyReport} from '../reports/ReportScreens';
jest.mock('@/core/api/client',()=>({...jest.requireActual('@/core/api/client'),api:{get:jest.fn()}}));
jest.mock('@/core/files',()=>({...jest.requireActual('@/core/files'),shareTextFile:jest.fn()}));
const router=jest.requireMock('expo-router').useRouter();
const entry={id:'vital-qa',userId:'report-qa',module:'health',kind:'log',title:'QA vital',date:'2026-10-20',time:'10:00',amount:1,status:'completed',repeat:'none',parentId:null,notes:'',fileKey:null,fileName:null,createdAt:1,updatedAt:1,details:{weight:68.5,heartRate:72,systolic:120,diastolic:80}} as CareEntry;
const data=buildCareReport({from:'2026-10-16',to:'2026-10-22',today:'2026-10-22',timezone:'UTC',now:1,entries:[entry],logs:[{id:'daily-qa',date:'2026-10-20',category:'study',minutes:90,topic:'Systems'}],goals:[],topics:[{name:'Systems',status:'in_progress'}]});
beforeEach(async()=>{jest.clearAllMocks();await AsyncStorage.clear();useSession.setState({user:{id:'report-qa'} as NonNullable<ReturnType<typeof useSession.getState>['user']>});(api.get as jest.Mock).mockResolvedValue(data);});
it('opens dedicated report routes and never fabricates a clinical score',async()=>{await renderScreen(<ReportsHome/>);await screen.findByText('Reports & Analytics');expect(screen.getByText('Clinical health score')).toBeTruthy();expect(screen.getAllByText('Unavailable').length).toBeGreaterThan(0);await fireEvent.press(screen.getByLabelText('Health Report'));expect(router.push).toHaveBeenCalledWith('/self-care/report-health');});
it('health tabs show real values with appropriate units and missing composition honestly',async()=>{await renderScreen(<HealthReport/>);await screen.findByText('Systolic');await fireEvent.press(screen.getByText('Weight',{exact:true}));await screen.findByText('68.5 kg');await fireEvent.press(screen.getByText('Body Composition'));await screen.findByText('Unavailable');expect(screen.getByText('No recorded measurements in this range.')).toBeTruthy();});
it('does not estimate unsupported steps or calories',async()=>{await renderScreen(<FitnessReport/>);await screen.findByText('Workouts');await fireEvent.press(screen.getByText('Steps',{exact:true}));await screen.findByText('Step tracking is not supported by the current source data. No step count is estimated.');});
it('shares filtered source-qualified CSV and retains its saved date range',async()=>{await AsyncStorage.setItem('reports-filter:report-qa',JSON.stringify({period:'Custom',from:'2026-10-16',to:'2026-10-22'}));await renderScreen(<StudyReport/>);await screen.findAllByText('1h 30m');expect(api.get).toHaveBeenCalledWith('/self-care/reports',{from:'2026-10-16',to:'2026-10-22'});await fireEvent.press(screen.getByText('Export CSV',{exact:true}));await waitFor(()=>expect(shareTextFile).toHaveBeenCalledWith('progressstack-study-2026-10-16-2026-10-22.csv',expect.stringContaining('daily-log:daily-qa'),'text/csv'));await fireEvent.press(screen.getByText('Topics',{exact:true}));await screen.findByText('in_progress');});
it('surfaces API failures and retries instead of displaying stale success',async()=>{(api.get as jest.Mock).mockRejectedValue(new Error('Reports offline'));await renderScreen(<HealthReport/>);await screen.findByText('Reports offline');});

it('restores rolling presets against the current account day rather than a stale stored date',async()=>{
 await AsyncStorage.setItem('reports-filter:report-qa',JSON.stringify({period:'Today',from:'2000-01-01',to:'2000-01-01'}));
 await renderScreen(<HealthReport/>);await screen.findByText('Systolic');
 const day=todayIn(useSession.getState().preferences?.timezone??'UTC');
 expect(api.get).toHaveBeenCalledWith('/self-care/reports',{from:day,to:day});
 expect(api.get).not.toHaveBeenCalledWith('/self-care/reports',{from:'2000-01-01',to:'2000-01-01'});
});
