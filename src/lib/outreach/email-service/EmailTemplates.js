const PCL_LOGO_URL = 'https://ltcsfdoawpmbdalisagj.supabase.co/storage/v1/object/public/gallery/pcl_logo_gold.png';
const PCL_LOGIN_URL = 'https://prudentiacollegeoflaw.com/login';

const generateEmailWrapper = (title, content) => `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <meta name="supported-color-schemes" content="dark">
    <title>${title}</title>
    <style>
        body { margin: 0; padding: 0; background-color: #050B16; color: #CBD5E1; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
        .shell { padding: 32px 14px; background: radial-gradient(circle at 50% 0%, rgba(245, 166, 35, 0.12) 0%, rgba(30, 58, 138, 0.12) 35%, #050B16 75%); background-color: #050B16; }
        .container { max-width: 600px; margin: 0 auto; background: linear-gradient(165deg, rgba(18, 32, 56, 0.88) 0%, rgba(9, 18, 34, 0.96) 100%); background-color: #0A1526; border-radius: 24px; overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.14); box-shadow: 0 28px 60px -15px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.18); backdrop-filter: blur(22px); -webkit-backdrop-filter: blur(22px); }
        .specular-bar { height: 2px; background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(245,166,35,0.65) 50%, rgba(255,255,255,0) 100%); }
        .header { background: linear-gradient(180deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.01) 100%); padding: 32px 24px 26px; text-align: center; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
        .logo-pill { width: 76px; height: 76px; margin: 0 auto 14px auto; padding: 8px; border-radius: 20px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.14); box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.18); box-sizing: border-box; }
        .header h1 { margin: 0; color: #FFFFFF; font-size: 21px; letter-spacing: 5px; text-transform: uppercase; font-weight: 800; font-family: 'Playfair Display', Georgia, serif; }
        .header p { margin: 6px 0 0 0; color: #F5A623; font-size: 10px; letter-spacing: 3.5px; text-transform: uppercase; font-weight: 700; }
        .content { padding: 32px 28px; color: #CBD5E1; line-height: 1.7; font-size: 15px; }
        .content p { margin: 0 0 15px 0; }
        .content h2 { color: #F8FAFC; font-size: 20px; margin: 0 0 20px 0; font-weight: 700; letter-spacing: -0.3px; padding-bottom: 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.10); }
        .highlight-box { background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.10); border-left: 3px solid #F5A623; padding: 18px 20px; margin: 22px 0; border-radius: 16px; color: #F8FAFC; font-weight: 600; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08); }
        .btn { display: inline-block; padding: 13px 28px; background: linear-gradient(135deg, #FBBF24 0%, #F5A623 55%, #D97706 100%); color: #06101E !important; text-decoration: none; border-radius: 12px; font-weight: 800; font-size: 12px; margin-top: 18px; border: 1px solid rgba(255, 255, 255, 0.30); box-shadow: 0 10px 24px -6px rgba(245, 166, 35, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.35); text-transform: uppercase; letter-spacing: 1.4px; }
        .footer { background: rgba(5, 11, 22, 0.75); padding: 24px; text-align: center; border-top: 1px solid rgba(255, 255, 255, 0.08); font-size: 11px; color: #64748B; line-height: 1.6; }
    </style>
</head>
<body>
    <div class="shell">
        <div class="container">
            <div class="specular-bar"></div>
            <div class="header">
                <div class="logo-pill">
                    <img src="${PCL_LOGO_URL}" alt="Prudentia College of Law" width="60" height="60" style="display: block; width: 60px; height: 60px; margin: 0 auto; object-fit: contain;" />
                </div>
                <h1>PRUDENTIA</h1>
                <p>College of Law</p>
            </div>
            <div class="content">
                ${content}
            </div>
            <div class="footer">
                &copy; ${new Date().getFullYear()} Prudentia College of Law &middot; Engineered by VALOR.<br>
                Automated Institutional Notification &middot; Authorized by the Registrar's Office.
            </div>
        </div>
    </div>
</body>
</html>`;

module.exports = {
    // --- STUDENT MAILS ---
    attendanceWarningTemplate: (studentName, currentPercentage) => generateEmailWrapper(
        "Attendance Warning",
        `<h2>Attendance Deficit Alert</h2>
        <p>Dear ${studentName},</p>
        <p>This is an automated notification regarding your academic attendance. As per the Bar Council of India (BCI) mandate, a minimum of 75% attendance is required to be eligible for the end-semester examinations.</p>
        <div class="highlight-box" style="border-left-color: #F87171; background: rgba(248, 113, 113, 0.08);">
            Current Attendance: <span style="color: #F87171; font-size: 18px; font-weight: 800;">${currentPercentage}%</span>
        </div>
        <p>Please ensure you attend your scheduled classes regularly to improve your standing. Failure to meet the mandate will result in exam debarment.</p>`
    ),

    feeReminderTemplate: (studentName, amount, dueDate, isOverdue = false) => generateEmailWrapper(
        isOverdue ? "Overdue Fee Alert" : "Fee Payment Reminder",
        `<h2>${isOverdue ? 'Overdue Fee Alert' : 'Fee Payment Reminder'}</h2>
        <p>Dear ${studentName},</p>
        <p>This is a reminder regarding your academic fee dues.</p>
        <div class="highlight-box" style="border-left-color: ${isOverdue ? '#F87171' : '#F5A623'};">
            Amount Due: <span style="color: ${isOverdue ? '#F87171' : '#F5A623'};">&#8377; ${amount}</span><br>
            Due Date: ${dueDate}
        </div>
        <p>${isOverdue ? 'Your payment is now overdue. Please clear your dues immediately to avoid late penalties and restrictions on portal access.' : 'Please ensure the payment is made on or before the due date.'}</p>
        <a href="${PCL_LOGIN_URL}" class="btn">Pay Now via ERP</a>`
    ),

    libraryDuesTemplate: (studentName, bookTitle, dueDate) => generateEmailWrapper(
        "Library Overdue Alert",
        `<h2>Library Book Overdue</h2>
        <p>Dear ${studentName},</p>
        <p>Our records indicate that you have an overdue book from the PCL Central Library.</p>
        <div class="highlight-box" style="border-left-color: #FBBF24;">
            Book Title: ${bookTitle}<br>
            Due Date: ${dueDate}
        </div>
        <p>Please return the book immediately to the library desk to halt further accumulation of late fines.</p>`
    ),

    // --- PARENT MAILS ---
    absenteeAlertTemplate: (parentName, studentName, date) => generateEmailWrapper(
        "Urgent: Absentee Alert",
        `<h2>Student Absentee Alert</h2>
        <p>Dear ${parentName},</p>
        <p>This is to inform you that your ward, <strong style="color: #F8FAFC;">${studentName}</strong>, has been marked absent for the initial periods today (${date}) without any prior approved leave.</p>
        <div class="highlight-box" style="border-left-color: #F87171; background: rgba(248, 113, 113, 0.08);">
            Status: <span style="color: #F87171;">ABSENT (Unexcused)</span><br>
            Date: ${date}
        </div>
        <p>We request you to kindly check with your ward or contact the college administration for clarification. Consistent absenteeism may affect examination eligibility.</p>`
    ),

    parentPerformanceReportTemplate: (parentName, studentName, month, attendance, remarks) => generateEmailWrapper(
        "Monthly Performance Report",
        `<h2>Monthly Academic Report</h2>
        <p>Dear ${parentName},</p>
        <p>Please find the performance summary for your ward, <strong style="color: #F8FAFC;">${studentName}</strong>, for the month of ${month}.</p>
        <div class="highlight-box">
            Monthly Attendance: <span style="color: #F5A623;">${attendance}%</span><br>
            Disciplinary/Academic Remarks: ${remarks || "Satisfactory"}
        </div>
        <p>You may log into the Parent Portal for a detailed breakdown of marks, attendance logs, and fee receipts.</p>
        <a href="${PCL_LOGIN_URL}" class="btn">Access Parent Portal</a>`
    ),

    // --- FACULTY MAILS ---
    timetableChangeTemplate: (facultyName, day, details) => generateEmailWrapper(
        "Timetable Alteration Alert",
        `<h2>Timetable Modification</h2>
        <p>Dear Prof. ${facultyName},</p>
        <p>Please be advised that there has been an administrative modification to your timetable for the upcoming week.</p>
        <div class="highlight-box">
            Affected Day: ${day}<br>
            Update Details: ${details}
        </div>
        <p>Please review your updated schedule on the Faculty Dashboard to ensure seamless academic delivery.</p>
        <a href="${PCL_LOGIN_URL}" class="btn">View Updated Timetable</a>`
    ),

    payrollDeficitWarningTemplate: (facultyName, loggedHours, requiredHours) => generateEmailWrapper(
        "Payroll Hours Deficit Warning",
        `<h2>Action Required: Logging Hours</h2>
        <p>Dear Prof. ${facultyName},</p>
        <p>This is an automated advisory from the Finance &amp; HR Department. As we approach the end of the payroll cycle, your logged clock-in hours are currently reflecting a deficit.</p>
        <div class="highlight-box" style="border-left-color: #FBBF24;">
            Hours Logged: <span style="color: #FBBF24;">${loggedHours} hrs</span><br>
            Minimum Requirement: ${requiredHours} hrs
        </div>
        <p>Please ensure that all your classes and biometric logs are synced and any missed manual punches are submitted for Admin approval before the 28th to avoid LOP (Loss of Pay) deductions.</p>`
    ),

    // --- SYSTEM & ONBOARDING MAILS ---
    welcomeEmailTemplate: (userName, role, portalUrl) => generateEmailWrapper(
        "Welcome to Prudentia College of Law",
        `<h2>Welcome to the PCL Digital Ecosystem</h2>
        <p>Dear ${userName},</p>
        <p>Your official <strong style="color: #F5A623;">${role}</strong> account has been successfully provisioned. You can now access your personalized dashboard, schedules, and digital resources.</p>
        <p>To get started, please log in using your newly issued credentials.</p>
        <a href="${portalUrl}" class="btn">Access Portal</a>`
    ),

    passwordResetTemplate: (userName, resetLink) => generateEmailWrapper(
        "Password Reset Request",
        `<h2>Secure Your Account</h2>
        <p>Dear ${userName},</p>
        <p>We received a request to reset the password for your Prudentia College of Law account. If you made this request, please click the button below to establish a new secure password.</p>
        <a href="${resetLink}" class="btn">Reset Password</a>
        <p style="margin-top: 24px; font-size: 12px; color: #94A3B8;">If you did not request a password reset, please ignore this email or contact the IT Helpdesk immediately.</p>`
    ),

    verificationEmailTemplate: (userName, otpCode) => generateEmailWrapper(
        "Identity Verification Code",
        `<h2>Identity Verification</h2>
        <p>Dear ${userName},</p>
        <p>To complete your secure login, please use the following One-Time Password (OTP):</p>
        <div class="highlight-box" style="text-align: center; background: rgba(245, 166, 35, 0.08); border: 1px solid rgba(245, 166, 35, 0.30); font-family: ui-monospace, monospace; font-size: 28px; letter-spacing: 6px; color: #F5A623; font-weight: 800;">
            ${otpCode}
        </div>
        <p style="font-size: 12.5px; color: #94A3B8;">This code will expire in 10 minutes. Do not share this code with anyone.</p>`
    ),

    contactFormNotificationTemplate: (senderName, senderEmail, subject, message) => generateEmailWrapper(
        "New Website Inquiry",
        `<h2>New Website Inquiry Received</h2>
        <p><strong style="color: #F8FAFC;">From:</strong> ${senderName} (${senderEmail})</p>
        <p><strong style="color: #F8FAFC;">Subject:</strong> ${subject}</p>
        <div class="highlight-box" style="font-weight: 400; font-style: italic; color: #E2E8F0;">
            "${message}"
        </div>
        <a href="mailto:${senderEmail}" class="btn">Reply to Sender</a>`
    )
};
