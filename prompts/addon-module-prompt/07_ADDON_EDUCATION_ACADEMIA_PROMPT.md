# EDUCATION & ACADEMIC INSTITUTION ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.education.school`  
> **Target Industry:** Private Schools, Colleges, Universities, Coaching Centers, Madrasas  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_education`  

---

## 1. Executive Overview & Industry Context
Educational institutions require specialized workflows distinct from commercial manufacturing: Student Information Systems (SIS), biometric/RFID gate attendance with automated parent SMS, exam grading & mark sheets, academic fee schedules (tuition, transport, lab, coaching), library book management, and student/parent web portals.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.education.school",
  "name": "Education & Academic Institution Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Education & Academia",
  "description": "Student SIS, biometric attendance with parent SMS alerts, exam grading report cards, fee billing, and library management.",
  "isolatedSchema": "addon_education",
  "entryAssembly": "backend/ERP.Addon.Education.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Education.Student.Manage", "name": "Manage Student Admissions & SIS", "category": "Education" },
    { "code": "Education.Attendance.Punch", "name": "Take Student Classroom Attendance", "category": "Education" },
    { "code": "Education.Exam.Grade", "name": "Enter Marks & Generate Report Cards", "category": "Education" },
    { "code": "Education.Fees.Collect", "name": "Collect Student Fees & Issue Receipts", "category": "Education" }
  ],
  "routes": [
    { "path": "/education/students", "component": "StudentRegistryView", "title": "Student SIS Directory" },
    { "path": "/education/attendance", "component": "StudentAttendanceView", "title": "Daily Gate & Class Attendance" },
    { "path": "/education/exams", "component": "ExamGradebookView", "title": "Examinations & Report Cards" },
    { "path": "/education/fees", "component": "FeeCollectionEngineView", "title": "Student Fee Ledgers" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Student Information System (SIS) & Admissions:**
   - Online application form, entrance evaluation, guardian contact details, blood group, academic history.
   - Student roll number and section assignment.
2. **Student Attendance & Parent SMS Alerts:**
   - RFID/Biometric gate scanners capture entry/exit timestamps.
   - Automatic instant SMS trigger to father/mother phone upon late arrival or absence.
3. **Academic Roster & Timetable Scheduler:**
   - Weekly class schedule mapping subjects, classrooms, and teacher periods without clashes.
4. **Examination, Grading & Report Cards:**
   - Mid-term, final, quiz mark entry, CGPA/letter grade calculation, automated visual student report card generator.
5. **Fee Collection & MFS Integration:**
   - Monthly tuition, annual session fee, transport route fee, and laboratory fee schedule.
   - Integration with bKash/Nagad/Rocket and cards for direct online fee payments.
   - Automated late fine calculation.
6. **Library Management:**
   - Book cataloging (ISBN, author, shelf location), book issue/return tracking, late fine collection.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_education;

CREATE TABLE IF NOT EXISTS addon_education.students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    admission_number VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    class_name VARCHAR(50) NOT NULL,
    section_name VARCHAR(20) NOT NULL,
    roll_number INT NOT NULL,
    guardian_name VARCHAR(150) NOT NULL,
    guardian_phone VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'Enrolled',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS addon_education.student_fees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES addon_education.students(id),
    fee_type VARCHAR(100) NOT NULL, -- Tuition, Transport, Exam, Lab
    billing_month VARCHAR(20) NOT NULL,
    amount_due NUMERIC(10, 2) NOT NULL,
    amount_paid NUMERIC(10, 2) DEFAULT 0.00,
    due_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Unpaid',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Finance Accounting:** Maps student fee receipts directly into cash/bank GL accounts and creates automated late payment penalty vouchers.
- **HR:** Synchronizes teacher attendance and workload allocation with staff payroll.

