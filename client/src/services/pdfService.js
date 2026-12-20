import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { attendanceService } from './attendanceService';
import { assignmentService } from './assignmentService';
import { getLocalDateStr } from '../utils/dateUtils';

export const pdfService = {
  /**
   * Generates Attendance Report PDF with Purple & Lavender theme
   */
  generateAttendanceReport: ({ student, attendanceList }) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Primary Purple Header Background (#6C4CE3)
    doc.setFillColor(108, 76, 227);
    doc.rect(0, 0, pageWidth, 42, 'F');

    // Title & Subtitle
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('Smart Student Attendance Report', 14, 20);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Official Academic Course Breakdown & Attendance Records', 14, 28);
    doc.text(`Generated on: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 14, 35);

    // Student Info Card
    doc.setFillColor(248, 246, 255); // #F8F6FF
    doc.setDrawColor(228, 219, 252); // #E4DBFC
    doc.roundedRect(14, 48, pageWidth - 28, 32, 3, 3, 'FD');

    doc.setTextColor(37, 33, 59); // #241B3D
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`Student Name: ${student?.studentName || student?.displayName || 'Student'}`, 20, 58);
    doc.text(`Roll Number: ${student?.rollNumber || 'N/A'}`, 20, 68);

    doc.text(`Department: ${student?.department || 'N/A'}`, pageWidth / 2 + 10, 58);
    doc.text(`Academic Year: ${student?.academicYear || 'N/A'}`, pageWidth / 2 + 10, 68);

    // Calculations strictly from recorded Present + Absent sessions
    const overall = attendanceService.computeOverallStats(attendanceList || []);
    const totalClasses = overall.totalClasses;
    const attendedClasses = overall.attendedClasses;
    const missedClasses = overall.missedClasses;
    const overallPctDisplay = overall.hasRecords ? `${overall.percentage.toFixed(1)}%` : 'No records';

    // Summary Metric Badges
    const cardY = 86;
    const cardWidth = (pageWidth - 28 - 9) / 4;

    const metrics = [
      { label: 'Overall Attendance', val: overallPctDisplay, color: !overall.hasRecords ? [117, 107, 138] : overall.isSafe ? [16, 185, 129] : [239, 68, 68] },
      { label: 'Total Classes Held', val: `${totalClasses}`, color: [108, 76, 227] },
      { label: 'Classes Attended', val: `${attendedClasses}`, color: [16, 185, 129] },
      { label: 'Classes Missed', val: `${missedClasses}`, color: [239, 68, 68] },
    ];

    metrics.forEach((m, idx) => {
      const x = 14 + idx * (cardWidth + 3);
      doc.setFillColor(241, 237, 255); // #F1EDFF
      doc.roundedRect(x, cardY, cardWidth, 22, 2, 2, 'F');
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(119, 113, 143); // #756B8A
      doc.text(m.label, x + cardWidth / 2, cardY + 7, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(m.color[0], m.color[1], m.color[2]);
      doc.text(m.val, x + cardWidth / 2, cardY + 16, { align: 'center' });
    });

    // Table with Faculty column
    const tableBody = (attendanceList || []).map((sub, i) => {
      const stats = attendanceService.computeSubjectStats(sub);
      const status = !stats.hasRecords ? 'NO RECORDS' : stats.isSafe ? 'SAFE (>= 75%)' : 'BELOW 75%';
      return [
        i + 1,
        sub.subjectName,
        sub.subjectCode || '—',
        sub.facultyName || '—',
        stats.totalClasses,
        stats.attendedClasses,
        stats.missedClasses,
        stats.hasRecords ? `${stats.percentage.toFixed(1)}%` : '—',
        status
      ];
    });

    doc.autoTable({
      startY: 114,
      head: [['#', 'Subject Name', 'Code', 'Faculty', 'Held', 'Attended', 'Missed', 'Percentage', 'Status']],
      body: tableBody.length > 0 ? tableBody : [['-', 'No subjects registered yet', '-', '-', 0, 0, 0, '—', 'NO RECORDS']],
      theme: 'grid',
      headStyles: {
        fillColor: [108, 76, 227], // #6C4CE3 Primary purple
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 9
      },
      styles: {
        fontSize: 8.5,
        cellPadding: 3.5,
        halign: 'center'
      },
      columnStyles: {
        1: { halign: 'left', fontStyle: 'bold' },
        3: { halign: 'left' },
        8: { fontStyle: 'bold' }
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 8) {
          if (data.cell.raw && data.cell.raw.includes('SAFE')) {
            data.cell.styles.textColor = [16, 185, 129];
          } else if (data.cell.raw && data.cell.raw.includes('BELOW 75')) {
            data.cell.styles.textColor = [239, 68, 68];
          } else if (data.cell.raw && data.cell.raw.includes('NO RECORDS')) {
            data.cell.styles.textColor = [117, 107, 138];
          }
        }
      }
    });

    // Footer signature & legal notice
    const finalY = (doc.lastAutoTable?.finalY || 180) + 16;
    doc.setTextColor(119, 113, 143);
    doc.setFontSize(8);
    doc.text('This is an official computer-generated academic record generated via Smart Student Assistant.', 14, finalY);
    doc.text('Minimum 75% attendance is required to appear in semester examinations.', 14, finalY + 5);

    // Save PDF
    doc.save(`Attendance_Report_${student?.rollNumber || 'Student'}_${getLocalDateStr()}.pdf`);
  },

  /**
   * Generates Productivity & Performance Report PDF
   */
  generateProductivityReport: ({ student, attendanceList, assignmentsList, studySessionsList, examsList, productivityScore }) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Primary Header (#241B3D Deep Dark Text)
    doc.setFillColor(37, 33, 59);
    doc.rect(0, 0, pageWidth, 42, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('Smart Student Productivity Report', 14, 20);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Comprehensive Academic Analytics, Study Metrics & Task Performance', 14, 28);
    doc.text(`Generated on: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 14, 35);

    // Student Profile Card
    doc.setFillColor(248, 246, 255);
    doc.setDrawColor(228, 219, 252);
    doc.roundedRect(14, 48, pageWidth - 28, 30, 3, 3, 'FD');

    doc.setTextColor(37, 33, 59);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`Student: ${student?.studentName || student?.displayName || 'Student'} (${student?.rollNumber || 'N/A'})`, 20, 58);
    doc.text(`Department: ${student?.department || 'N/A'} | Academic Year: ${student?.academicYear || 'N/A'}`, 20, 68);

    // Productivity Score Banner (#6C4CE3)
    const scoreY = 84;
    doc.setFillColor(108, 76, 227);
    doc.roundedRect(14, scoreY, pageWidth - 28, 28, 3, 3, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Overall Academic Productivity Score:', 22, scoreY + 12);

    doc.setFontSize(22);
    doc.text(`${productivityScore || 0}/100`, 22, scoreY + 22);

    const tier = productivityScore >= 85 ? 'Outstanding Performance' : productivityScore >= 70 ? 'Proficient & Consistent' : 'Requires Focus & Attention';
    doc.setFontSize(11);
    doc.text(`Tier: ${tier}`, pageWidth - 90, scoreY + 18);

    // Attendance Calculations strictly from recorded Present + Absent sessions
    const overallAtt = attendanceService.computeOverallStats(attendanceList || []);
    const totalClasses = overallAtt.totalClasses;
    const overallAttPct = overallAtt.hasRecords ? `${overallAtt.percentage.toFixed(1)}%` : 'No records yet';

    // Study Sessions Calculations
    const totalMinutes = (studySessionsList || []).reduce((acc, s) => acc + (Number(s.durationMinutes) || 0), 0);
    const totalHours = (totalMinutes / 60).toFixed(1);

    // Assignments Calculations
    const totalAssignments = (assignmentsList || []).length;
    const completedAssignments = (assignmentsList || []).filter(a => a.completed).length;
    const pendingAssignments = totalAssignments - completedAssignments;
    const overdueAssignments = (assignmentsList || []).filter(a => assignmentService.isOverdue(a.dueDate, a.completed)).length;

    // Metrics Table
    doc.autoTable({
      startY: 118,
      head: [['Module', 'Metric', 'Value', 'Assessment']],
      body: [
        ['Attendance', 'Total Classes Held', `${totalClasses}`, 'Recorded Present + Absent only'],
        ['Attendance', 'Overall Attendance %', overallAttPct, !overallAtt.hasRecords ? 'No attendance records yet' : overallAtt.isSafe ? 'Safe (>= 75%)' : `Below 75% (Need ${overallAtt.classesToReach75} more)`],
        ['Study Tracker', 'Total Study Hours Logged', `${totalHours} hrs (${totalMinutes} mins)`, `${studySessionsList?.length || 0} active study sessions`],
        ['Study Tracker', 'Daily Study Goal', `${student?.dailyGoalHours || 3} hours/day`, 'Standard Goal'],
        ['Assignments', 'Completed Tasks', `${completedAssignments} of ${totalAssignments}`, `${totalAssignments > 0 ? Math.round((completedAssignments / totalAssignments) * 100) : 0}% completion rate`],
        ['Assignments', 'Pending & Overdue Tasks', `${pendingAssignments} pending (${overdueAssignments} overdue)`, overdueAssignments > 0 ? 'Urgent attention required' : 'On Track'],
        ['Exams', 'Upcoming Examinations', `${(examsList || []).length} exams planned`, 'Tracked in schedule']
      ],
      theme: 'striped',
      headStyles: {
        fillColor: [36, 27, 61],
        textColor: 255,
        fontStyle: 'bold'
      },
      styles: { fontSize: 9, cellPadding: 4 }
    });

    // Recommendations Box
    const recY = (doc.lastAutoTable?.finalY || 180) + 12;
    doc.setFillColor(241, 237, 255);
    doc.roundedRect(14, recY, pageWidth - 28, 38, 2, 2, 'F');

    doc.setTextColor(37, 33, 59);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Key Recommendations & Insights:', 20, recY + 8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('• Prioritize high-weight assignments due in the coming 48 hours to preserve deadline compliance.', 20, recY + 16);
    doc.text('• Maintain steady study sessions using the Pomodoro technique to enhance retention.', 20, recY + 23);
    doc.text('• Ensure all subjects maintain minimum 75% attendance to prevent hall-ticket shortage issues.', 20, recY + 30);

    // Save PDF
    doc.save(`Productivity_Report_${student?.rollNumber || 'Student'}_${getLocalDateStr()}.pdf`);
  }
};
