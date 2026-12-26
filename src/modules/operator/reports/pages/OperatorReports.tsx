import { ReportView } from '../../../../components/common/ReportView';
import { useAuth } from '../../../../store/authStore';
export function OperatorReports() {
  const id = useAuth((s) => s.user?.operatorId);
  return <ReportView types={['Drivers', 'Vehicles', 'Trips', 'Earnings']} operatorId={id} />;
}
