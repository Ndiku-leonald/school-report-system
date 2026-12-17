import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  ScrollText,
  Settings,
  Shapes,
  SlidersHorizontal,
  UserPlus,
  Users,
} from "lucide-react";

import type { NavigationItem } from "@/types/navigation";

export const dashboardNavigation: NavigationItem[] = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
    permissions: ["DASHBOARD_VIEW"],
  },
  {
    label: "Students",
    href: "/dashboard/students",
    icon: GraduationCap,
    permissions: ["STUDENTS_VIEW_ALL", "STUDENTS_VIEW_ASSIGNED"],
  },
  {
    label: "Staff",
    href: "/dashboard/staff",
    icon: UserPlus,
    permissions: ["STAFF_VIEW"],
  },
  {
    label: "Academic setup",
    href: "/dashboard/academic",
    icon: Shapes,
    permissions: ["ACADEMIC_CONFIGURATION_VIEW"],
  },
  {
    label: "Teacher assignments",
    href: "/dashboard/assignments",
    icon: Users,
    permissions: ["ASSIGNMENTS_VIEW_ALL", "ASSIGNMENTS_MANAGE"],
  },
  {
    label: "Marks",
    href: "/dashboard/marks",
    icon: ListChecks,
    permissions: ["MARKS_VIEW_ALL"],
  },
  {
    label: "Approvals",
    href: "/dashboard/marks/review",
    icon: ClipboardCheck,
    permissions: ["MARKS_REVIEW", "MARKS_APPROVE"],
  },
  {
    label: "Reports",
    icon: FileText,
    href: "/dashboard/reports",
    permissions: ["REPORTS_VIEW_ALL", "REPORTS_GENERATE"],
  },
  {
    label: "Analytics",
    icon: BarChart3,
    href: "/dashboard/analytics",
    permissions: ["ANALYTICS_VIEW"],
  },
  {
    label: "Promotion",
    icon: SlidersHorizontal,
    href: "/dashboard/promotion",
    permissions: ["PROMOTION_VIEW"],
  },
  {
    label: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
    permissions: ["SCHOOL_SETTINGS_VIEW"],
  },
  {
    label: "Audit Logs",
    href: "/dashboard/audit",
    icon: ScrollText,
    permissions: ["AUDIT_VIEW"],
  },
];

export const teacherNavigation: NavigationItem[] = [
  {
    label: "Students",
    href: "/dashboard/students",
    icon: GraduationCap,
    permissions: ["STUDENTS_VIEW_ALL", "STUDENTS_VIEW_ASSIGNED"],
  },
  {
    label: "Academic setup",
    href: "/dashboard/academic",
    icon: BookOpen,
    permissions: ["ACADEMIC_CONFIGURATION_VIEW"],
  },
  {
    label: "Workspace",
    href: "/teacher",
    icon: LayoutDashboard,
    permissions: ["TEACHER_WORKSPACE_VIEW"],
  },
  {
    label: "My assignments",
    href: "/teacher/assignments",
    icon: BookOpen,
    permissions: ["ASSIGNMENTS_VIEW_OWN"],
  },
  {
    label: "Marks",
    href: "/teacher/marks",
    icon: ListChecks,
    permissions: ["MARKS_VIEW_ASSIGNED", "MARKS_ENTER"],
  },
];
