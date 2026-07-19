"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendTaskAssignmentEmail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const env_1 = require("../config/env");
let transporter;
async function createTransporter() {
    if (env_1.env.smtp.host && env_1.env.smtp.port) {
        transporter = nodemailer_1.default.createTransport({
            host: env_1.env.smtp.host,
            port: env_1.env.smtp.port,
            secure: env_1.env.smtp.port === 465,
            auth: {
                user: env_1.env.smtp.user,
                pass: env_1.env.smtp.pass,
            },
        });
    }
    else {
        // Generate test SMTP service account from ethereal.email
        const testAccount = await nodemailer_1.default.createTestAccount();
        console.log("No SMTP credentials provided, using Ethereal test account");
        transporter = nodemailer_1.default.createTransport({
            host: "smtp.ethereal.email",
            port: 587,
            secure: false,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass,
            },
        });
    }
}
createTransporter();
const sendTaskAssignmentEmail = async (to, taskTitle, projectName) => {
    if (!transporter)
        await createTransporter();
    try {
        const info = await transporter.sendMail({
            from: '"Staff Ops" <no-reply@staffops.com>',
            to,
            subject: `New Task Assigned: ${taskTitle}`,
            text: `You have been assigned a new task: "${taskTitle}" in project "${projectName}".`,
            html: `<b>You have been assigned a new task: "${taskTitle}"</b><p>Project: ${projectName}</p>`,
        });
        console.log("Message sent: %s", info.messageId);
        console.log("Preview URL: %s", nodemailer_1.default.getTestMessageUrl(info));
    }
    catch (error) {
        console.error("Error sending email:", error);
    }
};
exports.sendTaskAssignmentEmail = sendTaskAssignmentEmail;
