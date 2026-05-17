# Hospital OT Scheduling & Resource Management System

A comprehensive web-based application for managing hospital operation theatre scheduling, resource allocation, and payroll calculation.

## Features

### Core Functionality
- **Operation Theatre Management**: Schedule surgeries across multiple OTs with different equipment types
- **Surgeon Assignment**: Assign surgeons based on specialization and availability
- **Nurse Management**: Allocate nurses to surgeries based on qualification and shift timing
- **Emergency Handling**: Priority-based emergency surgery insertion with preemption logic
- **Maintenance Scheduling**: Block OTs for maintenance with automatic rescheduling
- **Payroll Calculation**: Comprehensive salary computation with overtime and emergency bonuses

### Advanced Features
- **Conflict Detection**: Automatic detection of scheduling conflicts
- **Resource Utilization**: Track OT and staff utilization statistics
- **Night Shift Bonuses**: Additional compensation for late-hour surgeries
- **Interactive Dashboard**: Real-time system status and statistics
- **Comprehensive Reports**: Detailed scheduling and payroll reports
- **Data Export**: Export reports to CSV format

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **UI Framework**: Custom CSS with responsive design
- **Icons**: Font Awesome
- **Architecture**: Modular JavaScript with ES6 classes

## Project Structure

```
sdp/
├── index.html              # Main application page
├── css/
│   └── styles.css          # Complete styling and responsive design
├── js/
│   ├── data-structures.js  # Core data classes and utilities
│   ├── scheduling-engine.js # Scheduling algorithm and logic
│   ├── emergency-handler.js # Emergency surgery management
│   ├── payroll-calculator.js # Salary and payroll computation
│   ├── ui-controller.js    # UI management and event handling
│   ├── demo-data.js        # Demo data loader for testing
│   └── main.js             # Application entry point
└── README.md               # This file
```

## Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- No server required - runs entirely in the browser

### Installation
1. Download or clone the project files
2. Open `index.html` in a web browser
3. The application will load and be ready to use

### Quick Start
1. Click **"Load Demo Data"** to populate the system with sample data
2. Click **"Generate Schedule"** to create a surgery schedule
3. Explore different tabs to view schedules, handle emergencies, and generate reports

## Usage Guide

### Dashboard
- View system statistics and status
- Quick access to main functions
- Real-time system status updates

### Data Input
- **Surgeons**: Add surgeon details with specialization and salary
- **Nurses**: Add nurses with qualification, shift timing, and specialization
- **Operation Theatres**: Configure OTs with equipment type and capacity
- **Surgeries**: Add surgery details with patient info and requirements

### Scheduling
- Automatic conflict-free schedule generation
- Priority-based scheduling (Emergency > Major > Minor)
- Resource constraint checking
- Real-time schedule visualization

### Emergency Handling
- Insert emergency surgeries with automatic preemption
- Displaced surgery rescheduling
- Emergency impact analysis

### Reports
- **Payroll Report**: Detailed salary calculations for all staff
- **Schedule Summary**: Overall scheduling statistics
- **Resource Utilization**: OT and staff efficiency metrics
- **Export**: Download reports in CSV format

## Data Model

### Core Entities
- **Surgery**: Patient info, type, duration, requirements
- **Operation Theatre**: Equipment type, capacity, maintenance status
- **Surgeon**: Specialization, working hours, salary
- **Nurse**: Qualification, shift timing, specialization
- **Payroll**: Salary calculation with bonuses and overtime

### Constraints
- No double-booking of OTs, surgeons, or nurses
- Equipment compatibility requirements
- Working hour limits for staff
- Maintenance blocking periods
- Emergency surgery priority handling

## Keyboard Shortcuts

- `Ctrl + D`: Load demo data
- `Ctrl + G`: Generate schedule
- `Ctrl + R`: Generate reports
- `Ctrl + E`: Export reports

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Performance Features

- Efficient scheduling algorithm (O(n²) complexity)
- Real-time UI updates
- Responsive design for all screen sizes
- Memory-efficient data structures

## Error Handling

- Comprehensive input validation
- Graceful error recovery
- User-friendly error messages
- Automatic conflict detection

## Demo Data

The system includes three demo data options:
- **Full Demo**: Maximum capacity for testing
- **Minimal Demo**: Quick testing with essential data
- **Stress Test**: Maximum load testing

## Development

### Code Architecture
- Modular ES6 classes for maintainability
- Separation of concerns between data, logic, and UI
- Event-driven architecture for user interactions
- Comprehensive error handling and logging

### Extending the System
- Add new equipment types in `data-structures.js`
- Implement additional scheduling algorithms in `scheduling-engine.js`
- Enhance UI components in `ui-controller.js`
- Add new report types in the corresponding modules

## Limitations

- Single-day scheduling (no multi-day support)
- Fixed 30-minute time slots
- Maximum resource limits (configurable in constants)
- No persistent storage (session-based only)

## Future Enhancements

- Multi-day scheduling
- Persistent data storage
- Advanced optimization algorithms
- Real-time collaboration
- Mobile app version
- Integration with hospital systems

## Support

For issues and questions:
1. Check browser console for error messages
2. Ensure all files are in the correct directory structure
3. Test with demo data first
4. Clear browser cache if experiencing issues

## License

This project is for educational and demonstration purposes.

---

**Version**: 1.0  
**Last Updated**: 2024  
**Compatibility**: Modern Browsers
