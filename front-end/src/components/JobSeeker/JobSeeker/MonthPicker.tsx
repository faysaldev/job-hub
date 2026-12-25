"use client";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { Input } from "@/src/components/ui/input";

/** Its own file, so that the calendar is only downloaded when someone edits. */
export default function MonthPicker({ id, value, onChange, disabled }: { id: string; value?: string; onChange: (value: string) => void; disabled?: boolean }) {
  return <DatePicker id={id} selected={value ? new Date(value) : null} onChange={(date: Date | null) => onChange(date?.toISOString() ?? "")} placeholderText="MM/YYYY" dateFormat="MM/yyyy" showMonthYearPicker disabled={disabled} autoComplete="off" wrapperClassName="w-full" customInput={<Input />} />;
}
