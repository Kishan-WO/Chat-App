import { format, isToday, isYesterday } from "date-fns";

export const formatMessageTime = (date) => {
  return format(new Date(date), "hh:mm a");
};

export const formatDateDivider = (date) => {
  const d = new Date(date);
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "dd MMM yyyy");
};
