import { Redirect, useLocalSearchParams } from 'expo-router';
import { MedicineList } from '../medicine/MedicineScreens';
export { medicineBase } from '../medicine/MedicineScreens';
/** Preserve existing notification and overview deep links into the dedicated flows. */
export function MedicineModule() {
    const { view } = useLocalSearchParams<{
        view?: string;
    }>();
    if (view === 'history')
        return <Redirect href="/self-care/medicine-history"/>;
    if (view === 'library')
        return <Redirect href="/self-care/medicine-inventory"/>;
    if (view === 'reminders')
        return <Redirect href="/self-care/medicine-settings"/>;
    return <MedicineList />;
}
