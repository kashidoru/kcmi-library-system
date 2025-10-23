# CHAPTER 3: DEVELOPMENT

## Development

The Web-Based Library Management System for King's College of Marbel Inc. was developed using the System Development Life Cycle (SDLC) framework. This structured approach ensured that each phase of development—from planning to maintenance—was carefully executed to meet the technical and functional requirements of the library management operations. The SDLC framework provided a systematic methodology that guided the development team in producing a reliable, scalable, and efficient system tailored to the needs of King's College of Marbel Inc.

Following the SDLC allowed the proponents to manage complexity effectively and ensure that each stage built upon the outcomes of the previous one. This structured process minimized errors, reduced redundancy, and provided clear direction for system planning, analysis, design, development, testing, deployment, and maintenance. By adhering to this framework, the proponents were able to deliver a well-organized and fully functional web-based and mobile application system that automates book borrowing, overdue tracking, inventory management, fine collection, and library transactions.

The SDLC approach ensured that the project met both user and technical requirements while staying within scope, budget, and timeline constraints. Through the SDLC, the proponents were able to integrate user feedback at each stage and maintain quality control throughout development. Ultimately, this framework led to the successful creation of an effective library management system that improves efficiency, reduces manual workload, and enhances both librarian productivity and borrower satisfaction.

## a) Development Methodology

The development of the Web-Based Library Management System for King's College of Marbel Inc. followed the System Development Life Cycle (SDLC) methodology. This framework was chosen for its systematic and organized process that ensures the delivery of a high-quality software product. The SDLC was divided into several distinct phases: Planning, Requirements Analysis, System Design, Development, Testing, Deployment, and Maintenance.

### i. Planning Phase

During this phase, the proponents identified the main goals of the project, the scope of the system, and its key deliverables. The planning stage also included the identification of resources, time allocation, and risk assessment. Meetings with the librarians and school administration were conducted to gather insights into their current manual processes and operational challenges, providing a clear foundation for the succeeding phases.

### ii. Requirements Analysis Phase

The proponents conducted comprehensive requirements gathering through interviews and observations at King's College of Marbel Inc. library. This process identified the functional and non-functional requirements needed to automate library operations, including user registration and authentication, book catalog management, borrowing and returning processes, overdue tracking and fine calculation, book reservation and renewal requests, lost and damaged book tracking, and report generation. The requirements gathered served as the foundation for the system's design and functionalities.

### iii. Design Phase

In this phase, the proponents created the system's overall design and architecture, defining user interfaces, data flow diagrams, database schema, and system processes. Wireframes and mockups were produced using Figma to visualize the interaction between system components and user roles, ensuring clarity and usability before actual development. The design phase included the creation of Use Case Diagrams, Context Diagrams, Data Flow Diagrams (Level 0 and Level 1), Entity Relationship Diagrams, and UI/UX Mockups for both web-based admin interface and mobile borrower application.

### iv. Development Phase

The coding and programming of the system took place in this phase. The proponents used Next.js 14 with App Router for backend development, Prisma ORM for database operations, and TypeScript for type safety. Frontend web development utilized React 18, TailwindCSS, and shadcn/ui component library. Mobile development employed React Native with Expo framework. The database layer used MySQL hosted on Railway. Additional services included Cloudinary for image storage, Gmail SMTP for email notifications, and Vercel for web application deployment.

Each module—such as user management, book catalog, borrowing and returning, reservation management, renewal requests, overdue tracking, fine management, and reporting—was developed and integrated systematically to ensure coherence and functionality. The proponents implemented a dual-interface system consisting of a web-based interface for librarians and a mobile application for borrowers.

### v. Testing Phase

After each module was developed, thorough testing was performed to ensure the system met the expected requirements. The testing process involved 10 professional testers from the IT field industries who evaluated the system based on the defined functional and non-functional requirements.

Functional Testing verified user registration and authentication, book borrowing and returning workflows, reservation and renewal request processing, fine calculation accuracy, and report generation completeness. Performance Testing evaluated system response times, database query efficiency, and concurrent user handling. Security Testing validated authentication mechanisms, password encryption, JWT token security, and role-based access control. Usability Testing assessed user interface intuitiveness and navigation flow. Integration Testing ensured seamless communication between web and mobile platforms. Compatibility Testing evaluated the web interface across different browsers and the mobile app on various Android devices.

Errors and bugs identified during this phase were promptly resolved to ensure optimal performance.

### vi. Deployment Phase

Once testing was complete, the system was deployed using modern cloud infrastructure. The web application was hosted on Vercel with SSL/TLS certificates configured. The database was hosted on Railway with automatic backups and encrypted connections. The mobile application was distributed through Android APK using Expo Build Services, made available through a custom landing page with QR code for download.

This deployment allowed the proponents to monitor real-world performance and ensure smooth integration with existing library workflows. Final adjustments and refinements were made based on feedback from librarians and borrowers during the pilot testing period.

### vii. Maintenance Phase

After deployment, the proponents established a maintenance plan for future updates and bug fixes to maintain the system's functionality over time. The maintenance phase ensures that the Web-Based Library Management System remains adaptive to technological changes and evolving library needs.

## b) Requirements Definition

The system's requirements were derived from both functional and non-functional perspectives to ensure completeness, reliability, and performance efficiency. These requirements guided the proponents during system testing and validation.

### i. Functional Requirements

Functional requirements refer to the specific operations the system performs, such as user management, book cataloging, handling borrowing and returns, processing fines, managing reservations, and generating reports.

**Suitability** – The system must meet the operational needs of King's College of Marbel Inc. library, ensuring each module functions as intended for respective user roles (Librarians, Students, and Teachers).

**Accuracy** – All transactions, fine calculations, and reports generated by the system must be accurate and consistent. Book availability status must update in real-time, and borrowing limits must be enforced correctly.

**Reliability** – The system must maintain stable performance during continuous operation, even during peak borrowing hours. Data synchronization between web and mobile platforms must be instantaneous and error-free.

**Security** – The system must implement proper authentication and data protection measures to prevent unauthorized access and safeguard confidential information. This includes JWT-based session management, bcrypt password hashing, role-based access control, email verification, OTP verification, photo approval system, and secure API endpoints.

**Compliance** – All implemented modules and data handling processes must comply with school policies, library regulations, and local data protection standards. The system must support Philippine Peso (₱) for fines and Philippine Standard Time (PST) for transactions.

### ii. Non-Functional Requirements

Non-functional requirements measure the quality of system performance and include functionality, reliability, security, and compliance.

**Performance Requirements** – Page load times must not exceed 3 seconds. Mobile app must respond within 1 second. Database queries must be optimized. System must handle at least 100 concurrent users. QR code scanning must complete within 2 seconds.

**Scalability** – System architecture must support growth in user base. Database must efficiently handle increasing book inventory and transaction history. Cloud infrastructure must auto-scale based on demand.

**Responsiveness** – Web interface must be fully responsive across desktop, tablet, and mobile viewports. Mobile app must adapt to different Android screen sizes and orientations. UI components must follow mobile-first design principles.

**Cultural Adaptability** – The system adheres to local standards by using currency format in Philippine Peso (₱), operating on Philippine Standard Time (PST, UTC+8), displaying dates in MM/DD/YYYY format, and using English as the interface language.

**Accessibility** – Interfaces must be intuitive for users with varying technical proficiency. Color contrast must meet WCAG 2.1 standards. Font sizes must be adjustable. Error messages must be clear and actionable.

Wireframes were created using Figma, allowing the team to visualize the layout and structure of each module's interface, including login screens, dashboards, book catalog, borrowing workflows, and reservation forms. Interactive prototypes were used to collect feedback from librarians and potential users before final implementation, minimizing design errors and improving usability.

## c) Design and Architecture

The Web-Based Library Management System for King's College of Marbel Inc. follows the Three-Tier Architecture Model, which separates the system into three logical layers to enhance scalability, maintainability, and performance.

### a) Presentation Tier (User Interface)

This layer provides the graphical user interface where users interact with the system. It includes dashboards for librarians and school administration, as well as the mobile application for students and teachers.

**Web-Based Interface (Librarian)** – Provides access to Dashboard, User Management Module, Book Inventory Management, Borrowing and Returning Module, Reservation Management, Renewal Request Management, Overdue and Fine Management, Lost and Damaged Book Tracking, Report Generation and Analysis, and OPAC.

**Mobile Application (Borrowers)** – Allows users to access User Registration, Login and Authentication, User Account Management, OPAC Mobile, Book Borrowing Request Interface, Book Renewal Request Module, Lost and Damaged Reporting Interface, Overdue Fine Overview, Book Reservation Module, Book Recommendation Module, and Book Request Module (Teachers only).

### b) Application Tier (Business Logic)

This layer manages the core processes, including user authentication, book management, transaction processing, fine calculation, reservation queue management, and report generation. It ensures that business rules are consistently applied and that user requests are processed efficiently.

The Authentication and Authorization Service handles JWT token generation and validation, implementing role-based access control for STUDENT, TEACHER, LIBRARIAN, and ADMIN roles. The Book Management Service performs book CRUD operations, generates QR codes for books and book copies, and tracks book condition. The Transaction Processing Service validates borrow requests and processes returns with condition assessment. The Fine Calculation Service detects overdue books and applies the fine calculation formula. The Reservation Management Service implements queue management using FIFO principles. The Renewal Request Service checks eligibility and manages the approval workflow. The Notification Service sends email notifications via Gmail SMTP and delivers in-app notifications. The Report Generation Service produces comprehensive reports for administrative analysis.

### c) Database Tier (Data Management)

This layer manages all stored data, including user accounts, books, book copies, transactions, reservations, renewal requests, fines, and reports. It ensures data integrity, security, and efficient retrieval for system operations.

Database Management features include Prisma ORM for type-safe database operations, automated migrations for schema versioning, foreign key constraints for referential integrity, indexes on frequently queried columns, transaction support for atomic operations, connection pooling, and automated backups on Railway platform.

Additionally, Use Case Diagrams, Activity Diagrams, Context Diagrams, and Data Flow Diagrams were developed to illustrate the interaction between system users and processes. These diagrams guided the implementation of business rules and ensured proper data flow throughout the system.

## d) Component and Database Design

The system was modularized, with each module addressing specific operational needs of the library.

### Backend Modules (Web-Based - Librarian):

**1. Login Module** – Provides secure login access for librarians to access all system features.

**2. User Authentication and Profiling Module** – Handles secure login access for all borrowers with role-based permissions. Supports account creation, viewing, photo approval, and password management.

**3. User Management Module** – Allows librarians to manage and oversee all borrower accounts efficiently. Includes approving new registrations, editing profiles, and managing account statuses.

**4. Book Catalog and Inventory Management Module** – Includes Book Entry for adding books with ISBN, title, author, publisher, publication year, edition, category, DDC classification, call number, shelf location, pages, and condition; Book Catalog for viewing and managing organized book listings; and Book Update and Removal for modifying book information.

**5. Book Borrowing and Returning Module** – Supports borrowing and returning through QR code scanning. Transactions are logged with controls for borrowing limits, overdue restrictions, and renewal eligibility.

**6. Overdue Tracking and Fine Module** – Includes Overdue Detection for identifying overdue books, Fine Calculation for auto-generating fines, Fine Collection for recording unpaid fines, and Fine Payment for confirming payments, waiving, or adjusting fines.

**7. Book Request Module (For Teachers)** – Teachers can request new books for the library's collection. Requests are reviewed by librarians and forwarded to administration.

**8. Report Generation and Analysis Module** – Generates various reports including total borrowed books, most borrowed books, unreturned books, lost and damaged books, overdue and fine collection, and book condition history.

### Frontend Web Modules (Librarian):

**9. Dashboard Module** – Provides overview of library activities including total books, active users, borrowed books, available copies, and real-time inventory summaries.

**10. Lost and Damaged Book Tracking Module** – Allows librarians to review and record reported lost or damaged books, track replacements or fines, and update book status.

**11. Book Reservation Management Module** – Allows librarians to track reserved books, prioritize based on request order, and confirm when books are ready for pickup.

**12. Online Public Access Catalog (OPAC)** – Allows librarians to search books using filters including title, author, subject, publication year, category, availability status, and location.

### Mobile Application Modules (Borrowers):

**13. User Registration Module** – Entry point for new borrowers to register. Students must upload their student ID and an actual selfie as proof of enrollment.

**14. Login Module** – Allows borrowers to securely log in to their accounts on the mobile application. Role-based access ensures students and teachers only access applicable features.

**15. User Account Management Module** – Allows borrowers to view borrowing history, current loans, due dates, and existing fines, as well as update profile information.

**16. Online Public Access Catalog (OPAC)** – Allows borrowers to search books using filters including title, author, subject, publication year, category, availability status, and location information.

**17. Book Borrowing Request Interface** – Borrowers initiate book borrowing via mobile, to be verified and completed by librarian face-to-face. Status updates are visible to borrowers.

**18. Book Renewal Request Module** – Allows borrowers to request renewal of borrowed books before the due date. Renewals are subject to system checks and require librarian approval.

**19. Lost and Damaged Reporting Module** – Enables borrowers to report lost or damaged books directly through the app, triggering backend review.

**20. Overdue Fine Overview Module** – Displays details of overdue fines and their status, with prompts to settle them in person.

**21. Book Reservation Module** – Borrowers can reserve books that are currently unavailable. If a book is already reserved, borrowers are notified and placed in queue.

**22. Book Recommendation Module** – Shows personalized book suggestions based on borrowing history using an intelligent scoring algorithm.

**23. Book Request Module (For Teachers Only)** – Teachers can request new books for the library through the mobile app. Requests are forwarded to librarian and administration.

### The Database Design

The database design was constructed using MySQL as the relational database management system hosted on Railway. An Entity Relationship Diagram (ERD) was created to define table relationships, followed by the normalization process up to the Third Normal Form (3NF) to eliminate redundancy and maintain data integrity. The logical database model was then converted into a physical data model using Prisma ORM for implementation and testing using simulated data to validate its reliability and consistency.

## e) Database Design (RDBMS)

### a) Entity Relationship Diagram (ERD)

The Entity Relationship Diagram (ERD) was utilized in designing the system's database by visually representing the relationships between entities such as Users, Books, Book Copies, Transactions, Reservations, Fines, and Requests. It defines the overall database structure, showing how each entity connects and how data is interrelated. This ensures that all library operations—such as borrowing processing, reservation tracking, fine calculation, and report generation—are efficiently organized and managed within the system.

### b) Logical Data Model

In this stage, the system's database structure was organized through the normalization process to eliminate redundancy and ensure efficient data storage. Tables such as User, Book, BookCopy, BorrowTransaction, Fine, Reservation, and RenewalRequest were arranged and optimized to maintain data consistency and logical relationships. This logical data model provides a clear and efficient representation of how the library's information flows within the system.

### c) Physical Data Model

The logical model was then converted into a physical model using MySQL with Prisma ORM. Actual database tables, primary and foreign key relationships, and constraints were created to ensure data accuracy and enforce referential integrity. This step prepared the system for implementation by making the database structure functional and ready for integration with the web-based and mobile platforms.

### d) Validation

The database model and system interfaces were validated using simulated data such as student registrations, book borrowing transactions, fine calculations, reservation requests, and renewal approvals. Validation ensured that the database could handle real-world library operations without data loss or integrity issues. The user interface was also tested by interacting with forms, buttons, QR code scanners, and input fields to confirm that all features worked as expected. This thorough validation process verified that both the back-end database and front-end interfaces were stable, reliable, and ready for deployment, ensuring seamless performance across all system components.

Proponents utilized Next.js 14, a modern React-based web framework, for web development. Next.js is recognized for its performance optimization, server-side rendering, built-in API routes, and excellent developer experience. As an open-source framework, it allows proponents to modify and extend functionalities. Additionally, Next.js simplifies tasks such as routing, authentication, and database management with its expressive syntax and vast library of packages.

## f) Interface Design

The interface was designed to be user-friendly, responsive, and consistent across all devices. TailwindCSS was used for the front-end layout to ensure adaptive rendering on desktops, tablets, and mobile devices. Each interface was designed according to user roles.

### a) Librarian Interface (Web-Based)

Provides access to dashboards, user management, book inventory, borrowing and returning, reservation management, renewal request management, overdue and fine management, lost and damaged book tracking, report generation, and OPAC.

### b) Borrower Interface (Mobile Application)

Allows users to access registration, login, account management, book catalog, borrowing requests, renewal requests, lost and damaged reporting, fine overview, reservations, recommendations, and book requests (teachers only).

### c) Navigation and Design Principles

The use of intuitive icons, responsive buttons, and clear navigation ensures ease of use and reduces the learning curve for all system users. The UI design ensures that colors, typography, and layouts are consistent throughout the system, maintaining a professional and coherent interface.

## g) Security Design

Security is a crucial element of the Web-Based Library Management System for King's College of Marbel Inc. The system implements several security mechanisms to ensure data confidentiality, integrity, and availability.

### a) Authentication and Access Control

Each user must log in using secure credentials. Role-based access ensures users can only access modules relevant to their function. The system implements JWT for stateless authentication, bcrypt password hashing, email verification, OTP for password reset, session management, photo approval system, and multi-factor authentication.

### b) Data Encryption

Sensitive data such as passwords and personal information are encrypted to prevent unauthorized access. Passwords are protected through bcrypt hashing, JWT Tokens are signed with secret keys, database connections use SSL/TLS encryption, API endpoints enforce HTTPS-only communication, and email communications utilize TLS encryption via Gmail SMTP.

### c) Database Security

MySQL privileges were configured to restrict unauthorized modifications or data breaches. Security measures include separate database user with limited privileges, connection string stored in environment variables, no direct database access from client-side code, input validation and sanitization, prepared statements via Prisma ORM, regular automated backups, and database firewall rules.

These security measures protect the system from data loss, unauthorized access, and external threats.

## h) Usability and User Experience (UX)

The system's usability design focuses on efficiency, intuitiveness, and accessibility. Users can easily navigate between modules, reducing time spent learning system functions. The UI design ensures that colors, typography, and layouts are consistent throughout the system, maintaining a professional and coherent interface.

### a) Performance Requirements

The system performs optimally even during high traffic hours, with fast load times and efficient database queries. The system was optimized through Next.js Server Components, image optimization via Cloudinary CDN, lazy loading, database connection pooling, caching strategies, and code splitting.

### b) Scalability

The system architecture allows for the addition of new features or modules as the library expands. Vercel provides automatic horizontal scaling, Railway supports database scaling, modular architecture enables feature additions, and API versioning supports backward compatibility.

### c) Responsiveness

The web-based interface adjusts seamlessly across devices, ensuring consistent usability for desktop and mobile users. Responsive breakpoints include mobile (640px), tablet (768px), laptop (1024px), desktop (1280px), and large desktop (1536px).

### d) Cultural Adaptability

The system adheres to local cultural and business norms by using the Philippine Peso (₱) for transactions and following Philippine Standard Time (PST, UTC+8). The system uses English as the interface language, MM/DD/YYYY date format, and comma thousands separator for numbers.

## i) Compliance

The Web-Based Library Management System for King's College of Marbel Inc. complies with its defined functional and non-functional requirements as specified during the planning and analysis phases. Each module was tested to ensure conformance to expected outcomes. Functional testing confirmed that reservation, borrowing, returning, fine calculation, and reporting modules performed as designed. Performance and security evaluations demonstrated that the system meets standards for reliability, efficiency, and data protection.

Through adherence to the SDLC framework and compliance with established development standards, the Web-Based Library Management System for King's College of Marbel Inc. successfully achieved its objectives of automating library operations, improving service delivery, and enhancing overall management efficiency.

---

**Development Team:**

**Proponents:**  
Main Programmer – [Name]  
Assistant Programmer – [Name]  
Documentation Specialist – [Name]

**Adviser:**  
[Adviser Name], [Title/Credentials]

**School:**  
King's College of Marbel Inc.  
[Address]

**Development Period:**  
Start: Second Semester, School Year 2023-2024  
Completion: First Semester, School Year 2024-2025

---

**Document Version:** 1.0  
**Last Updated:** October 22, 2025  
**Prepared By:** Development Team – Library Management System Project
