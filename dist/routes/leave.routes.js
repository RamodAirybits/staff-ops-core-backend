"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const leave_controller_1 = require("../controllers/leave.controller");
const router = (0, express_1.Router)();
router.post("/allocate", leave_controller_1.allocateLeaves);
router.post("/apply", leave_controller_1.applyLeave);
router.get("/month/:month", leave_controller_1.getLeaveMonthSummary);
exports.default = router;
