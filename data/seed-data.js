// Fictional records for local demonstrations only. These are not club records.
const seedData = {
  members: [
    { id: 'M-1008', name: 'Aarav Sharma', email: 'aarav.sharma@example.test', phone: '+91 90000 10008', sport: 'Cricket', plan: 'Premium', status: 'Active', joined: '2026-12-08' },
    { id: 'M-1007', name: 'Diya Nair', email: 'diya.nair@example.test', phone: '+91 90000 10007', sport: 'Badminton', plan: 'Basic', status: 'Active', joined: '2026-12-06' },
    { id: 'M-1006', name: 'Kabir Rao', email: 'kabir.rao@example.test', phone: '+91 90000 10006', sport: 'Football', plan: 'Annual', status: 'Active', joined: '2026-12-04' },
    { id: 'M-1005', name: 'Ananya Iyer', email: 'ananya.iyer@example.test', phone: '+91 90000 10005', sport: 'Yoga', plan: 'Premium', status: 'Pending', joined: '2026-12-02' },
    { id: 'M-1004', name: 'Vihaan Patel', email: 'vihaan.patel@example.test', phone: '+91 90000 10004', sport: 'Basketball', plan: 'Basic', status: 'Active', joined: '2026-11-29' },
    { id: 'M-1003', name: 'Meera Joshi', email: 'meera.joshi@example.test', phone: '+91 90000 10003', sport: 'Swimming', plan: 'Annual', status: 'Active', joined: '2026-11-25' },
    { id: 'M-1002', name: 'Ishaan Kumar', email: 'ishaan.kumar@example.test', phone: '+91 90000 10002', sport: 'Tennis', plan: 'Premium', status: 'Inactive', joined: '2026-11-18' },
    { id: 'M-1001', name: 'Sara Thomas', email: 'sara.thomas@example.test', phone: '+91 90000 10001', sport: 'Running', plan: 'Basic', status: 'Active', joined: '2026-11-12' },
  ],
  coaches: [
    { id: 'C-01', name: 'Arjun Mehta', sport: 'Cricket', specialty: 'Batting & fielding' },
    { id: 'C-02', name: 'Maya Iyer', sport: 'Badminton', specialty: 'Footwork & technique' },
    { id: 'C-03', name: 'Rohan Singh', sport: 'Football', specialty: 'Youth development' },
    { id: 'C-04', name: 'Priya Patel', sport: 'Yoga', specialty: 'Mobility & recovery' },
    { id: 'C-05', name: 'Dev Shah', sport: 'Swimming', specialty: 'All-level swim coaching' },
  ],
  sports: [
    { id: 'SP-01', name: 'Cricket', members: 34 }, { id: 'SP-02', name: 'Badminton', members: 28 },
    { id: 'SP-03', name: 'Football', members: 26 }, { id: 'SP-04', name: 'Yoga', members: 22 },
    { id: 'SP-05', name: 'Basketball', members: 19 }, { id: 'SP-06', name: 'Swimming', members: 16 },
    { id: 'SP-07', name: 'Tennis', members: 14 }, { id: 'SP-08', name: 'Running', members: 12 },
  ],
  facilities: [
    { id: 'FA-01', name: 'Eastside Courts', type: 'Outdoor courts', status: 'Open' },
    { id: 'FA-02', name: 'Rally Fieldhouse', type: 'Cricket and football field', status: 'Open' },
    { id: 'FA-03', name: 'Indoor Court 2', type: 'Badminton court', status: 'Open' },
    { id: 'FA-04', name: 'Lap pool', type: 'Swimming pool', status: 'Open' },
  ],
  plans: [
    { id: 'PL-01', name: 'Basic', price: 999, period: 'month', members: 42 },
    { id: 'PL-02', name: 'Premium', price: 1799, period: 'month', members: 58 },
    { id: 'PL-03', name: 'Annual', price: 17999, period: 'year', members: 31 },
  ],
  events: [
    { id: 'EV-01', title: 'Sunday Miles 5K', sport: 'Running', date: '2027-01-10', time: '6:30 AM', venue: 'Riverside Park', registrations: 24 },
    { id: 'EV-02', title: 'Rally on the Sand', sport: 'Volleyball', date: '2027-01-17', time: '4:30 PM', venue: 'Eastside Courts', registrations: 18 },
    { id: 'EV-03', title: 'Winter Cricket Cup', sport: 'Cricket', date: '2027-01-24', time: '8:00 AM', venue: 'Rally Fieldhouse', registrations: 36 },
    { id: 'EV-04', title: 'Community Badminton Social', sport: 'Badminton', date: '2027-02-02', time: '5:00 PM', venue: 'Indoor Court 2', registrations: 16 },
  ],
  payments: [
    { id: 'PAY-2408', member: 'Aarav Sharma', memberId: 'M-1008', amount: 1799, date: '2026-12-08', method: 'UPI', status: 'Paid' },
    { id: 'PAY-2407', member: 'Diya Nair', memberId: 'M-1007', amount: 999, date: '2026-12-06', method: 'Card', status: 'Paid' },
    { id: 'PAY-2406', member: 'Ananya Iyer', memberId: 'M-1005', amount: 1799, date: '2026-12-02', method: 'UPI', status: 'Pending' },
    { id: 'PAY-2405', member: 'Vihaan Patel', memberId: 'M-1004', amount: 999, date: '2026-11-29', method: 'Cash', status: 'Paid' },
    { id: 'PAY-2404', member: 'Meera Joshi', memberId: 'M-1003', amount: 17999, date: '2026-11-25', method: 'Card', status: 'Paid' },
    { id: 'PAY-2403', member: 'Ishaan Kumar', memberId: 'M-1002', amount: 1799, date: '2026-11-18', method: 'UPI', status: 'Overdue' },
    { id: 'PAY-2402', member: 'Sara Thomas', memberId: 'M-1001', amount: 999, date: '2026-11-12', method: 'Card', status: 'Paid' },
  ],
  attendance: [
    { id: 'AT-301', memberId: 'M-1008', member: 'Aarav Sharma', activity: 'Cricket nets', date: '2026-12-12', time: '7:00 AM', status: 'Present' },
    { id: 'AT-302', memberId: 'M-1007', member: 'Diya Nair', activity: 'Badminton basics', date: '2026-12-12', time: '8:30 AM', status: 'Present' },
    { id: 'AT-303', memberId: 'M-1004', member: 'Vihaan Patel', activity: 'Strength Lab', date: '2026-12-12', time: '9:00 AM', status: 'Expected' },
    { id: 'AT-304', memberId: 'M-1003', member: 'Meera Joshi', activity: 'Swim club', date: '2026-12-12', time: '10:00 AM', status: 'Expected' },
    { id: 'AT-305', memberId: 'M-1001', member: 'Sara Thomas', activity: 'Sunday Miles', date: '2026-12-12', time: '6:30 AM', status: 'Absent' },
  ],
  schedules: [
    { id: 'SC-01', sport: 'Cricket nets', coach: 'Arjun Mehta', day: 'Mon, Wed, Fri', time: '7:00 AM', venue: 'Practice nets' },
    { id: 'SC-02', sport: 'Badminton basics', coach: 'Maya Iyer', day: 'Tue, Thu', time: '8:30 AM', venue: 'Indoor Court 2' },
    { id: 'SC-03', sport: 'Football academy', coach: 'Rohan Singh', day: 'Mon, Thu', time: '4:00 PM', venue: 'Main field' },
    { id: 'SC-04', sport: 'Move & Flow yoga', coach: 'Priya Patel', day: 'Daily', time: '6:00 PM', venue: 'Studio A' },
    { id: 'SC-05', sport: 'Swim club', coach: 'Dev Shah', day: 'Wed, Sat', time: '10:00 AM', venue: 'Lap pool' },
  ],
};

export default seedData;
