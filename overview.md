# Physio Clinic app: project overview

## What it is

Physio Clinic is a mobile app for Android and iOS. It runs the day-to-day work of a physiotherapy clinic in one place: patients, doctors, appointments, consultations and prescriptions.

Everyone uses the same app, but each person sees a different version of it depending on their role. The app talks to the clinic's own server, which stores all records and decides what each user is allowed to see and change.

## Who uses it

There are four roles. Each person signs in with their email and password and sees only what their role allows.

### Admin

The admin runs the clinic and has full access.

- A clinic overview dashboard with appointment statistics, recent appointments and recent patient registrations.
- Adds doctors and edits their details. A new doctor's login is created with a one-time temporary password, which the admin passes on. The doctor must change it at their first sign-in.
- Sets each doctor's weekly schedule: which days they work, and one or more shifts per day, chosen in 15-minute steps. Appointment slots follow this schedule.
- Adds and edits patients, and books appointments.

### Receptionist

The receptionist runs the front desk.

- A front-desk dashboard showing which doctors are available and today's queue of patients.
- Registers new patients and edits their details.
- Books appointments for patients.

### Doctor

- A dashboard with today's appointments, upcoming appointments and an overview of the week.
- Sees their patients, each patient's appointments, consultation history and prescriptions.
- Doctors don't register patients or book appointments; the front desk does that.

### Patient

- A home screen with their next appointment, their most recent prescription and today's exercises.
- Books their own appointments from the doctor's free slots, and can cancel them.
- Sees their prescriptions and can share one, for example with a pharmacy.
- Sees their own profile.

## Key features

### Accounts and sign-in

- Patients can create their own account. Staff accounts are created by the admin.
- Forgotten passwords are reset with a one-time code sent by email.
- Anyone given a temporary password must choose their own at first sign-in.
- A user stays signed in, and the session renews itself quietly in the background. Signing out ends the session on the server as well.

### Patients

- Each patient record holds personal details, date of birth, gender, blood group, address and an emergency contact.
- The clinic assigns every patient a unique patient code.
- Staff can search the patient list and filter it.

### Doctors

- Each doctor has a professional profile: specialization, qualification, years of experience, registration number and consultation fee.
- Each doctor has a weekly schedule of working days and shifts.

### Appointments

- Appointments are booked from free time slots. These come from the doctor's weekly schedule, skipping clinic holidays and slots already taken.
- Each appointment moves through these stages: **Booked → Confirmed → Checked in → In consultation → Completed**. It can also end as **Cancelled** or **No-show**.
- A cancellation records its reason.

### Clinical records

- Consultation notes, prescriptions and treatment progress are kept for each patient.
- Prescriptions can be shared straight from the app.

## How access is controlled

Each role has a fixed set of permissions, such as "can add patients" or "can manage doctors". The app hides anything a role is not allowed to do. The server checks the same rules again on every request, so access does not depend on the app alone. Patients can only ever see their own records.

## Current status

The app is being built in phases, with a review after each one.

**Done so far**

- Visual design and shared building blocks.
- Sign-in, password reset and role-based navigation.
- A dashboard for each role.
- Patient and doctor lists and detail pages.
- Adding and editing patients and doctors.
- Doctor weekly schedules.
- Booking appointments, and patients cancelling their own.

**Coming next**

- Admin management screens.
- Tools for doctors to write consultations, prescriptions and treatment plans in the app.
- Receptionist workflows: check-in, status updates and rescheduling. The server already supports these.
- Patient history views.
- A final round of polishing and testing.

**Known gaps**

Some things shown in the app have no data behind them yet, because the server does not provide it:

- A doctor's live "busy" or "off duty" status.
- Doctor ratings.
- A few list filters.

These show as empty or neutral values for now.

## Technology at a glance

- **Mobile app:** React Native, written in JavaScript, for Android and iOS from one codebase.
- **Navigation:** a bottom tab bar whose tabs are tailored to each role.
- **Forms:** built-in checks catch missing or invalid details before anything is sent to the server.
- **Server:** a Node.js (Express) service with a PostgreSQL database. It provides a JSON API and uses secure, short-lived sign-in tokens. It also sends emails, for example temporary passwords and reset codes.
- **Quality:** automated tests cover the app's data handling, and a code style checker keeps the code consistent.
