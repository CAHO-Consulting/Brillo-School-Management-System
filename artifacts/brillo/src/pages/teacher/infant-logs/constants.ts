import { Camera, BookOpen, Stethoscope, Moon, Droplets } from "lucide-react";
import { createElement } from "react";

export type ActionKey = "photo" | "activity" | "feeding" | "diaper" | "nap" | "health";

export const LOG_ICONS: Record<string, string> = {
  feeding: "🍼", nap: "😴", diaper: "🧷", mood: "😊",
  milestone: "🌟", health_check: "🩺",
};

export interface QuickAction {
  key: ActionKey;
  icon: React.ReactNode;
  labelKey: string;
  color: string;
}

export const QUICK_ACTIONS: QuickAction[] = [
  { key: "photo",    icon: createElement(Camera,      { className: "w-6 h-6" }), labelKey: "logs.post_photo",    color: "bg-primary/10 text-primary" },
  { key: "activity", icon: createElement(BookOpen,    { className: "w-6 h-6" }), labelKey: "logs.post_activity", color: "bg-secondary/15 text-secondary" },
  { key: "feeding",  icon: "🍼",                                                  labelKey: "logs.log_feeding",   color: "bg-amber-100 text-amber-700" },
  { key: "diaper",   icon: createElement(Droplets,    { className: "w-6 h-6" }), labelKey: "logs.log_diaper",    color: "bg-blue-100 text-blue-600" },
  { key: "nap",      icon: createElement(Moon,        { className: "w-6 h-6" }), labelKey: "logs.log_nap",       color: "bg-indigo-100 text-indigo-600" },
  { key: "health",   icon: createElement(Stethoscope, { className: "w-6 h-6" }), labelKey: "logs.health_check",  color: "bg-rose-100 text-rose-600" },
];

export const SHEET_TITLES: Record<ActionKey, string> = {
  photo:    "logs.sheet_photo",
  activity: "logs.sheet_activity",
  feeding:  "logs.sheet_feeding",
  diaper:   "logs.sheet_diaper",
  nap:      "logs.sheet_nap",
  health:   "logs.sheet_health",
};

export const CLASSROOM_ID = 1;
export const STAFF_ID     = 1;
