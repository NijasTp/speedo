Speedo – Trip Analysis & Tracking

Speedo is a MERN stack web application that enables users to upload CSV files containing vehicle trip data and visualize important insights about their journeys.

The application analyzes trip data to identify the route travelled, idle locations, speeding events, and other useful trip information.

Features

- **CSV Upload:** Upload CSV files containing vehicle trip data.
- **Trip Route Visualization:** Visualize the path travelled during a trip.
- **Idle Detection:** Identify locations where the vehicle remained stationary.
- **Speeding Detection:** Detect instances where the vehicle exceeded the defined speed limit.
- **Trip Analysis:** Extract meaningful insights from uploaded trip records.
- **Data Visualization:** Present trip information in an easy-to-understand format.

Tech Stack

- **Frontend:** React.js
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Language:** JavaScript / TypeScript
- **File Processing:** CSV parsing

 How It Works

1. Users upload a CSV file containing vehicle trip data.
2. The backend processes the uploaded CSV file.
3. Trip records are analyzed to extract movement and speed information.
4. The application identifies:
   - Route travelled
   - Idle locations and duration
   - Speeding locations and events
   - Other trip-related information
5. The processed results are displayed on the frontend.

# Installation and Setup

 Prerequisites

- Node.js
- npm
- MongoDB

 1. Clone the Repository

```bash
git clone https://github.com/nijastp/speedo.git
cd speedo
```

 2. Install Dependencies

Install backend dependencies:

```bash
cd backend
npm install
```

Install frontend dependencies:

```bash
cd ../frontend
npm install
```

3. Environment Variables

Create a `.env` file inside the backend directory and configure the required environment variables.

```env
PORT=3000
MONGO_URI=your_mongodb_connection_string
```

Add any other environment variables required by your implementation.

 4. Run the Application

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend in a separate terminal:

```bash
cd frontend
npm run dev
```

 Project Structure

```text
speedo/
├── frontend/        # React frontend
├── backend/         # Express backend
└── README.md
```

 Future Improvements

- Support for additional trip data formats.
- Advanced trip analytics and reporting.
- Exportable trip reports.
- Historical trip comparison.
- Enhanced map-based visualization.

---

Speedo – Turning raw trip data into meaningful insights.
