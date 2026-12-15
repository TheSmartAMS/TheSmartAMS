"""Centralized Excel (.xlsx), PDF (.pdf), and formula-safe CSV institutional report generator."""

import csv
import io
from datetime import datetime, timezone
from fpdf import FPDF
from fpdf.enums import XPos, YPos
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from sqlalchemy.orm import Session

from app.services.analytics import (
    get_academic_analytics,
    get_attendance_analytics,
    get_co_and_exam_analytics,
    get_fee_analytics,
    get_workload_analytics,
)

FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def sanitize_csv_cell(val: object) -> str:
    """Protect spreadsheet CSV exports against Excel/Calc formula injection."""
    if val is None:
        return ""
    s = str(val)
    if s and s[0] in FORMULA_PREFIXES:
        return "'" + s
    return s


def _safe_pdf_text(val: object) -> str:
    if val is None:
        return ""
    s = str(val).replace("₹", "Rs. ").replace("—", "-").replace("→", "->")
    return s.encode("latin-1", "replace").decode("latin-1")


def _build_report_dataset(
    db: Session,
    report_type: str,
    department_code: str | None = None,
    semester: int | None = None,
) -> tuple[str, list[str], list[list[object]], list[tuple[str, object]]]:
    """Return (title, headers, rows, kpi_summary) from authoritative database analytics."""
    if report_type == "attendance_shortage":
        att = get_attendance_analytics(db, department_code=department_code, semester=semester, page=1, page_size=5000)
        headers = ["Register No", "Name", "Department", "Semester", "Section", "Attendance %", "Deficit %", "Severity"]
        rows = [
            [
                r["registerNo"], r["name"], r["departmentCode"], r["semester"],
                r["section"], r["attendancePct"], r["deficitPct"], r["severity"],
            ]
            for r in att["shortageList"]["items"]
        ]
        kpis = [
            ("Threshold %", f"{att['thresholdPct']}%"),
            ("Students Evaluated", att["summary"]["totalStudents"]),
            ("Below Threshold", att["summary"]["belowThresholdCount"]),
            ("Critical (<65%)", att["summary"]["criticalBelow65Count"]),
        ]
        return ("Attendance Shortage Report", headers, rows, kpis)

    if report_type == "academic_performance":
        acad = get_academic_analytics(db, department_code=department_code, semester=semester, page=1, page_size=5000)
        headers = ["Register No", "Name", "Department", "Year", "Semester", "Section", "CGPA", "Attendance %", "Arrears", "Latest Result"]
        rows = [
            [
                r["registerNo"], r["name"], r["departmentCode"], r["year"],
                r["semester"], r["section"], r["cgpa"], r["attendancePct"], r["arrearCount"], r["latestResult"],
            ]
            for r in acad["studentPerformance"]["items"]
        ]
        kpis = [
            ("Students", acad["summary"]["totalStudents"]),
            ("Average CGPA", acad["summary"]["avgCgpa"] if acad["summary"]["avgCgpa"] is not None else "N/A"),
            ("Pass %", f"{acad['summary']['passPercentage']}%" if acad["summary"]["passPercentage"] is not None else "N/A"),
            ("With Arrears", acad["summary"]["studentsWithArrears"]),
        ]
        return ("Academic Performance Report", headers, rows, kpis)

    if report_type == "faculty_workload":
        wl = get_workload_analytics(db, department_code=department_code, page=1, page_size=5000)
        headers = ["Faculty ID", "Name", "Department", "Designation", "Min Hrs", "Max Hrs", "Scheduled Periods", "Optimized Hrs", "Utilization %", "Overloaded"]
        rows = [
            [
                r["facultyId"], r["facultyName"], r["departmentCode"], r["designation"],
                r["minWeeklyHours"], r["maxWeeklyHours"], r["scheduledPeriods"],
                r["latestOptimizedHours"] if r["latestOptimizedHours"] is not None else "N/A",
                r["utilizationPct"], "YES" if r["overloaded"] else "NO",
            ]
            for r in wl["facultyWorkload"]["items"]
        ]
        kpis = [
            ("Total Faculty", wl["summary"]["totalFaculty"]),
            ("Avg Max Hours", wl["summary"]["avgMaxWeeklyHours"] if wl["summary"]["avgMaxWeeklyHours"] is not None else "N/A"),
            ("Avg Scheduled", wl["summary"]["avgScheduledPeriods"] if wl["summary"]["avgScheduledPeriods"] is not None else "N/A"),
            ("Overloaded", wl["summary"]["overloadedCount"]),
        ]
        return ("Faculty Workload Analytics Report", headers, rows, kpis)

    if report_type == "co_attainment":
        co = get_co_and_exam_analytics(db, department_code=department_code, page=1, page_size=5000)
        headers = ["Subject Code", "Subject Name", "Department", "CO", "Threshold %", "Direct %", "Indirect %", "Final %", "Level", "Students Met"]
        rows = [
            [
                r["subjectCode"], r["subjectName"], r["departmentCode"], r["coCode"],
                r["targetThresholdPct"], r["directAttainmentPct"], r["indirectAttainmentPct"],
                r["finalAttainmentPct"], f"Level {r['attainmentLevel']}",
                f"{r['studentsAboveThreshold']}/{r['totalStudents']}",
            ]
            for r in co["coSnapshots"]["items"]
        ]
        kpis = [
            ("COs Configured", co["coSummary"]["outcomesConfiguredCount"]),
            ("Snapshots Computed", co["coSummary"]["snapshotsComputedCount"]),
            ("Avg Final %", f"{co['coSummary']['avgFinalAttainmentPct']}%" if co["coSummary"]["avgFinalAttainmentPct"] is not None else "N/A"),
            ("Exams Scheduled", co["examSummary"]["total"]),
        ]
        return ("Examination & CO Attainment Report", headers, rows, kpis)

    if report_type == "fee_reconciliation":
        fee = get_fee_analytics(db, department_code=department_code, page=1, page_size=5000)
        headers = ["Register No", "Student Name", "Department", "Total Billed", "Total Paid", "Pending Amount", "Status"]
        rows = [
            [
                r["studentRegNo"], r["studentName"], r["departmentCode"],
                r["totalBilled"], r["totalPaid"], r["pendingAmount"], r["status"],
            ]
            for r in fee["accounts"]["items"]
        ]
        kpis = [
            ("Accounts", fee["summary"]["accountsCount"]),
            ("Total Billed", fee["summary"]["totalBilled"]),
            ("Total Collected", fee["summary"]["totalCollected"]),
            ("Total Pending", fee["summary"]["totalPending"]),
        ]
        return ("Fee Reconciliation Report", headers, rows, kpis)

    if report_type == "institutional_summary":
        acad = get_academic_analytics(db, department_code=department_code, semester=semester, page=1, page_size=50)
        headers = ["Department", "Students", "Faculty", "Avg CGPA", "Avg Attendance %", "Pass %", "Arrears", "Placed"]
        rows = [
            [
                d["departmentCode"], d["studentCount"], d["facultyCount"], d["avgCgpa"],
                d["avgAttendancePct"], d["passPct"], d["arrearsCount"], d["placedCount"],
            ]
            for d in acad["byDepartment"]
        ]
        kpis = [
            ("Total Students", acad["summary"]["totalStudents"]),
            ("Average CGPA", acad["summary"]["avgCgpa"] if acad["summary"]["avgCgpa"] is not None else "N/A"),
            ("Pass Percentage", f"{acad['summary']['passPercentage']}%" if acad["summary"]["passPercentage"] is not None else "N/A"),
            ("Exams Scheduled", acad["summary"]["totalExamsScheduled"]),
        ]
        return ("Institutional Department Summary Report", headers, rows, kpis)

    raise ValueError(f"Unsupported report type: {report_type}")


def export_report_bytes(
    db: Session,
    report_type: str,
    fmt: str,
    department_code: str | None = None,
    semester: int | None = None,
) -> tuple[bytes, str, str]:
    """Generate (content_bytes, media_type, filename) for csv, xlsx, or pdf formats."""
    title, headers, rows, kpis = _build_report_dataset(db, report_type, department_code=department_code, semester=semester)
    scope_tag = (department_code or "ALL").upper()
    fmt_lower = fmt.lower()

    if fmt_lower == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([sanitize_csv_cell(h) for h in headers])
        for row in rows:
            writer.writerow([sanitize_csv_cell(cell) for cell in row])
        return buf.getvalue().encode("utf-8-sig"), "text/csv; charset=utf-8", f"{report_type}_{scope_tag}.csv"

    if fmt_lower == "xlsx":
        wb = Workbook()
        ws = wb.active
        ws.title = "Report Data"

        header_fill = PatternFill(start_color="1E3152", end_color="1E3152", fill_type="solid")
        header_font = Font(color="FFFFFF", bold=True)

        ws.append([title, f"Scope: {scope_tag}", f"Generated UTC: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M')}"])
        ws.append([])
        ws.append(headers)
        for col_idx in range(1, len(headers) + 1):
            cell = ws.cell(row=3, column=col_idx)
            cell.fill = header_fill
            cell.font = header_font

        for row in rows:
            sanitized = [f"'{c}" if isinstance(c, str) and c and c[0] in FORMULA_PREFIXES else c for c in row]
            ws.append(sanitized)

        summary_ws = wb.create_sheet(title="Summary KPIs")
        summary_ws.append(["Metric", "Value"])
        summary_ws.cell(row=1, column=1).font = Font(bold=True)
        summary_ws.cell(row=1, column=2).font = Font(bold=True)
        for k, v in kpis:
            summary_ws.append([k, v])

        out = io.BytesIO()
        wb.save(out)
        return (
            out.getvalue(),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            f"{report_type}_{scope_tag}.xlsx",
        )

    if fmt_lower == "pdf":
        pdf = FPDF(orientation="L", unit="mm", format="A4")
        pdf.set_auto_page_break(auto=True, margin=12)
        pdf.add_page()
        pdf.set_font("Helvetica", "B", 14)
        pdf.cell(0, 9, _safe_pdf_text(f"THE SMART AMS - {title}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0, 6, _safe_pdf_text(f"Department Scope: {scope_tag} | Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        kpi_line = " | ".join(f"{k}: {v}" for k, v in kpis)
        pdf.set_font("Helvetica", "B", 9)
        pdf.cell(0, 7, _safe_pdf_text(kpi_line), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.ln(2)

        usable_w = pdf.w - 2 * pdf.l_margin
        col_w = usable_w / max(1, len(headers))

        pdf.set_fill_color(30, 49, 82)
        pdf.set_text_color(255, 255, 255)
        pdf.set_font("Helvetica", "B", 8)
        for h in headers:
            pdf.cell(col_w, 7, _safe_pdf_text(h)[:22], border=1, fill=True)
        pdf.ln()

        pdf.set_text_color(20, 20, 20)
        pdf.set_font("Helvetica", "", 8)
        if not rows:
            pdf.cell(usable_w, 8, "No database records available for the selected filters.", border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        else:
            for row in rows[:250]:
                for cell in row:
                    pdf.cell(col_w, 6, _safe_pdf_text(cell)[:24], border=1)
                pdf.ln()

        pdf_bytes = bytes(pdf.output())
        return pdf_bytes, "application/pdf", f"{report_type}_{scope_tag}.pdf"

    raise ValueError(f"Unsupported export format: {fmt}")
