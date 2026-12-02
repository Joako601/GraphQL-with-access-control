import { DayPicker, type DayPickerProps } from 'react-day-picker'
import { es } from 'react-day-picker/locale'
import 'react-day-picker/style.css'
import './calendar.css'

// Adaptación de Calendar de shadcn/ui para los tokens y el tamaño de FinMetrics.
export default function Calendar(props: DayPickerProps) {
  return <DayPicker locale={es} weekStartsOn={1} {...props} className="workspace-calendar" />
}
