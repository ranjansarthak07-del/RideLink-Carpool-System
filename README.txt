# Carpool System (DBMS Project)

This project is a Carpool Management System where users can create rides, join rides using stops, and share travel cost based on distance. It includes a wallet system and stored procedure for fare settlement.

Setup Steps

1. Extract Project folder

   * Extract the ZIP file
   * Open the extracted folder

2. Database Setup

   * Open MySQL
   * Create database:

     ```sql
     CREATE DATABASE carpool;
     ```
   * Import file:

     ```bash
     mysql -u root -p carpool < carpool.sql
     ```

3. Backend Setup

   ```bash
   cd carpool-backend
   npm install
   node app.js
   ```

   Runs on: http://localhost:5000

4. Frontend Setup

   ===bash
   cd carpool-frontend
   npm install
   npm run dev
   ```

   Runs on: http://localhost:5173

## Features

* Ride creation with stops
* Stop-based booking
* Distance-based fare calculation
* Wallet system (credit/debit)
* Stored procedure for fare settlement
* Auto ride completion

Ensure MySQL is running and `.env` has correct DB credentials.
