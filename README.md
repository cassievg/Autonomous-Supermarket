# Autonomous Supermarket

## Purpose
This project aims to build a simulated IGA-styled supermarket environment with an operational period of 07:00 to 22:00 that runs for 60 days. Located in Swanston Street / Melbourne Town Hall vicinity, Melbourne CBD, the supermarket is managed solely by a company manager who monitors the market's operations remotely.

## Technology Stack
Backend:
- Node.js
- Express.js (REST API)
- SQLite3 (DB)
- Javascript

Frontend:
- React.js
- Javascript
- Material UI (UI Components)
- CSS

# Installation and Running
Before running the application, ensure that Node.js and npm are installed.
1. Download the project or clone the repository
2. Open the terminal on the IDE and navigate to the backend using `cd backend`.
3. Install dependencies by running `npm install`.
4. Run the backend using `node server.js`.
5. Open another terminal and navigate to the frontend using `cd frontend`.
6. Install dependencies by running `npm install`.
7. Run the frontend using `npm run dev`.

The frontend and backend must be running in parallel on separate terminals. The frontend can be accessed in the given URL (`http://localhost:5173`) as well as the backend in `http://localhost:3000`.

# Running the Program
The SQLite database is stored in the backend. The schemas, creation queries, handler, and database initialization logic can be viewed in `./db`. All the database tables and data are stored in `./data`.

To create a new run, simply access the application and click on the '+' button on the top right. This will bring you to the run initialization menu. Configurations can be edited here, otherwise default values can be applied by clicking 'Apply Default'. Afterwards, save the configurations by clicking 'Complete Initialization'. This will redirect you to another page to kickstart the program. To begin the run simulation, click 'Run Simulation'. This starts the full 60-day cycle, and takes only a few seconds to complete. Once the run has been completed, it will load the commercial report data. Then you will be redirected to the report page containing all the required reports. 

Complete Initialization is responsible for generating the run snapshots data based on the provided configurations, while Run Simulation is responsible for actually starting the 60-day simulation run.

# System Architecture and Data Flow
## Model Configuration
Users can configure their supermarkets by supplying the initialization menu with any additional products or any changes to the editable brain rules. This will not affect other simulations, but new products will be added to the master data table, enabling it for selection in future runs.

Models are split into two categories: master and snapshot. Master tables hold all the master data, including customers, brain rules, products, and categories. On the other hand, snapshots assign the chosen configurations to a certain `run_id`. This enforces ownership of data based on run, and prevents future runs from affecting past runs. While there are master data that can be appended through the frontend, snapshot data is completely controlled by the backend.

## SQLite History
The backend logic controls all the data related to the simulation run, from database read and writes, to calculations and processing. Throughout the 60-day period, data gets created, updated, and fetched day-by-day. The frontend communicates through API endpoints, but data is validated and handled fully by the backend. 

## Reporting
Report calculations and related data aggregations were only done after the run has been completed. The full reporting logic can be viewed in the backend, with the full 60-day report created in `reportCalc.js`, and the daily reports created in `dailiesCalc.js`. Reporting only takes data from the snapshot tables, with their ownerships identified using `run_id`. The frontend presents the results as Business Performance, Inventory Performance, Business Diagnosis, Commercial Assurance, and Daily Operations. The Daily Operations report passes the chosen day number and identified run ID to fetch each data. It is not all calculated and rendered in one go.

## Assurance
The commercial assurance checks the consistency, integrity, and completeness of the recorded simulation data. It checks inventory movements, operations, cash balances, and activities to identify inconsistencies. Presented visually as a clear and readable report, it ensures credibility of its results.

# Models and Rules
## Customer/Demand Model
Customers are given the following attributes:
- Type: Customer type, such as commuter and weekly shopper.
- Shopping mission: Their goal of grocery shopping in the supermarket, such as urgent replenishment and quick top-up.
- Active period: Their active window, such as mornings and weekdays.
- Preferred category: Their category preferences.

The following predefined variables are used in demand calculation:
- MISSION_CATEGORIES: A preferable category pool according to the mission. For example, those with meal tonight mission would more likely go for cooking ingredients.
- PRODUCT_QTY: A quantity range to determine the possible product quantities chosen by the customers according to their type. For example, impulsive snackers would have a much smaller product quantity range than urgent replenishment shoppers.
- BASKET_SIZE: A basket size range to determine the range of basket size according to customer type. For example, impulsive snackers would have a much smaller basket size than weekly shoppers.

Customer visits and their baskets are determined using the probability-based model, utilizing these variables as multipliers to create weighted probabilities, supporting a dynamic customer/demand model rather than a fully randomized one. This determines their visit probabilities and basket generations. Preferred categories also increases the selection probability.

## Store Brain
Brain rules and brain activities are stored in different tables. While brain rules hold the master data for brain rule combinations of thresholds and ranges that triggers detections and certain brain activities, brain events hold the snapshot data of brain activities that happened within that run.

In this system, only the general ROP (Reorder Point), maximum stock, and expiry threshold can be edited. Slow-moving observatory windows are not. Instead, they are stored in the backend `./variables`. This is set to ensure that the simulation can properly track slow-moving products, as observatory periods that are too long or too short can increase false positives and false negatives.

The store brain observes the stock and operations during stock checking, which happens at the end of the day. It logs low-stock detections and product expiries, including those that have already expired and those that are reaching expiry.

# AI Collaboration
The following AI chatbots were used to assist this task:
- ChatGPT
- Gemini
- Claude

AI was used mostly for tedious tasks such as recreating CRUD methods for all the database and its different parameters. AI also assisted with SQL queries and test scripts. Multiple refactor attempts were also made in the backend, including introduction of new table attributes, new conditions, and new logic flows. These were assisted by AI. AI also helped with optimization, such as reducing recursive querying. CSS and frontend layout were also AI-generated.

Before implementing the AI-generated code snippets and solutions, I read them and researched any confusing bits to fully understand how they work. This helps with future debugging with and without AI. During my collaboration with AI, however, I noticed several issues with their responses. Firstly, ChatGPT and Claude often hallucinate, frequently inventing new methods, creating duplicate code, and straying from my instructions. Most times I create the logic flow beforehand, and simply ask the AI to clean and fix it. This has been the best solution to combat the hallucinations so far.

# Technical and Modelling Limitations
This model is simply a fictional simulation of a supermarket environment. Some variables, as mentioned, are hardcoded into the program. The brain does not use machine learning and is not intelligent enough to implement flexible replenishment activities and profit maximizing strategies. Therefore, the simulation often ends with a huge loss than profit, especially with such a large inventory but an unbalanced customer base. This can be further balanced by enlarging the customer base even more, but it will also cost simulation speed.

# Submitted Run
The run that I have chosen to submit, completed with all the reports, is Run 8. It is located in the dashboard, labeled as Run #8. Reports can be accessed using the navigation tabs on the left of the presentation screen, including commercial reports, commercial assurance, and daily reports. The day selection for the daily reports is presented as a dropdown box at the top right, filled with the list of completed days, that is, day 1-60.