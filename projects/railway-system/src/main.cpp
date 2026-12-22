#include <iostream>
#include <string>
#include <limits>
#include <iomanip>

#include "Train.h"
#include "Passenger.h"
#include "Station.h"
#include "ScheduleManager.h"
#include "RailwayNetwork.h"
#include "RouteOptimizer.h"
#include "TicketManager.h"
#include "Analytics.h"
#include "Utils.h"

// ================================================================
//  main.cpp  –  Smart Railway Network Scheduling & Route
//               Optimization System
//  DSA Project | Semester II
// ================================================================

// ── Global System Objects ─────────────────────────────────────────
ScheduleManager schedMgr;
RailwayNetwork  network;
TicketManager   ticketMgr;

// ──────────────────────────────────────────────────────────────────
//  SEED DATA  –  Pre-load sample trains, passengers, graph
// ──────────────────────────────────────────────────────────────────
void loadSampleData() {
    // ── Trains ────────────────────────────────────────────────────
    Train t1(101, "Deccan Queen",     "Mumbai",    "Pune",     "07:15", "10:05", 200, 45,  1);
    Train t2(102, "Shatabdi Express", "Delhi",     "Agra",     "06:00", "08:10", 350, 120, 1);
    Train t3(103, "Rajdhani Express", "Delhi",     "Mumbai",   "16:35", "08:15", 500, 200, 2);
    Train t4(104, "Duronto Express",  "Kolkata",   "Chennai",  "09:00", "07:30", 450, 10,  2);
    Train t5(105, "Gatimaan Express", "Delhi",     "Agra",     "08:10", "09:50", 300, 300, 1);
    Train t6(106, "Jan Shatabdi",     "Pune",      "Nashik",   "05:45", "09:15", 180, 90,  3);
    Train t7(107, "Humsafar Express", "Mumbai",    "Hyderabad","19:00", "10:00", 400, 175, 2);

    t4.delayMinutes = 25;   // delayed train for analytics demo
    t6.delayMinutes = 10;

    schedMgr.addTrain(t1); schedMgr.addTrain(t2);
    schedMgr.addTrain(t3); schedMgr.addTrain(t4);
    schedMgr.addTrain(t5); schedMgr.addTrain(t6);
    schedMgr.addTrain(t7);

    // Register train IDs in BST
    for (const auto& t : schedMgr.getTrains())
        network.insertTrainID(t.trainID);

    // ── Passengers ────────────────────────────────────────────────
    Passenger p1(1001, "Arjun Sharma",   27, 'M', "TKT-1001", 101);
    Passenger p2(1002, "Priya Nair",     32, 'F', "TKT-1002", 102);
    Passenger p3(1003, "Ravi Kumar",     45, 'M', "TKT-1003", 103);
    Passenger p4(1004, "Anjali Singh",   22, 'F', "TKT-1004", 104);
    Passenger p5(1005, "Mohan Verma",    38, 'M', "TKT-1005", 105);
    Passenger p6(1006, "Kavya Reddy",    29, 'F', "TKT-1006", 106);

    schedMgr.addPassenger(p1); schedMgr.addPassenger(p2);
    schedMgr.addPassenger(p3); schedMgr.addPassenger(p4);
    schedMgr.addPassenger(p5); schedMgr.addPassenger(p6);

    // Insert tickets in hash table
    ticketMgr.insertTicket("TKT-1001", 1001);
    ticketMgr.insertTicket("TKT-1002", 1002);
    ticketMgr.insertTicket("TKT-1003", 1003);
    ticketMgr.insertTicket("TKT-1004", 1004);
    ticketMgr.insertTicket("TKT-1005", 1005);
    ticketMgr.insertTicket("TKT-1006", 1006);

    // ── Graph ─────────────────────────────────────────────────────
    // Stations (name, ID)
    network.addStation("Mumbai",    1);
    network.addStation("Pune",      2);
    network.addStation("Nashik",    3);
    network.addStation("Delhi",     4);
    network.addStation("Agra",      5);
    network.addStation("Jaipur",    6);
    network.addStation("Kolkata",   7);
    network.addStation("Chennai",   8);
    network.addStation("Hyderabad", 9);
    network.addStation("Bengaluru", 10);

    // Edges (from, to, distKm, timeMin, bidirectional)
    network.addEdge("Mumbai",    "Pune",      150, 210);
    network.addEdge("Pune",      "Nashik",    210, 270);
    network.addEdge("Mumbai",    "Nashik",    170, 240);
    network.addEdge("Delhi",     "Agra",      200, 120);
    network.addEdge("Delhi",     "Jaipur",    280, 270);
    network.addEdge("Agra",      "Jaipur",    240, 200);
    network.addEdge("Mumbai",    "Hyderabad", 710, 780);
    network.addEdge("Hyderabad", "Chennai",   630, 600);
    network.addEdge("Chennai",   "Bengaluru", 350, 360);
    network.addEdge("Kolkata",   "Chennai",  1660,1200);
    network.addEdge("Mumbai",    "Delhi",    1400,1080);
    network.addEdge("Hyderabad", "Bengaluru", 570, 480);
    network.addEdge("Pune",      "Hyderabad", 560, 600);

    // Simulate usage counts for analytics
    network.recordRouteUsage("Mumbai", "Pune");
    network.recordRouteUsage("Mumbai", "Pune");
    network.recordRouteUsage("Mumbai", "Pune");
    network.recordRouteUsage("Delhi",  "Agra");
    network.recordRouteUsage("Delhi",  "Agra");
    network.recordRouteUsage("Mumbai", "Hyderabad");
}

// ──────────────────────────────────────────────────────────────────
//  MENU HANDLERS
// ──────────────────────────────────────────────────────────────────

// 1. Train Management
void menuTrainManagement() {
    while (true) {
        Utils::printHeader("1. TRAIN MANAGEMENT");
        std::cout << "  [1] Add Train\n"
                  << "  [2] Update Train\n"
                  << "  [3] Delete Train\n"
                  << "  [4] Display All Trains\n"
                  << "  [5] Find Train by ID\n"
                  << "  [0] Back\n";
        int ch = Utils::getIntInput("Choice: ");

        if (ch == 0 || ch == -1) break;

        if (ch == 1) {
            Utils::printHeader("ADD TRAIN");
            int    id   = Utils::getIntInput("Train ID: ");
            std::string nm   = Utils::getStringInput("Name: ");
            std::string src  = Utils::getStringInput("Source Station: ");
            std::string dst  = Utils::getStringInput("Destination Station: ");
            std::string dep  = Utils::getStringInput("Departure Time (HH:MM): ");
            std::string arr  = Utils::getStringInput("Arrival Time   (HH:MM): ");
            int    tot  = Utils::getIntInput("Total Seats: ");
            int    av   = Utils::getIntInput("Available Seats: ");
            int    prio = Utils::getIntInput("Priority (1=High 2=Med 3=Low): ");
            Train t(id, nm, src, dst, dep, arr, tot, av, prio);
            schedMgr.addTrain(t);
            network.insertTrainID(id);

        } else if (ch == 2) {
            int id = Utils::getIntInput("Train ID to update: ");
            Train* existing = schedMgr.findTrainByID(id);
            if (!existing) { Utils::printError("Train not found."); }
            else {
                std::cout << "  Current data:\n"; existing->display();
                std::string nm   = Utils::getStringInput("New Name (blank=keep): ");
                if (nm.empty()) nm = existing->name;
                int tot = Utils::getIntInput("New Total Seats: ");
                int av  = Utils::getIntInput("New Available Seats: ");
                int prio = Utils::getIntInput("New Priority (1/2/3): ");
                Train updated = *existing;
                updated.name = nm; updated.totalSeats = tot;
                updated.availableSeats = av; updated.priority = prio;
                schedMgr.updateTrain(id, updated);
            }

        } else if (ch == 3) {
            int id = Utils::getIntInput("Train ID to delete: ");
            schedMgr.deleteTrain(id);
            network.removeTrainID(id);

        } else if (ch == 4) {
            schedMgr.displayAllTrains();

        } else if (ch == 5) {
            int id = Utils::getIntInput("Train ID: ");
            Train* t = schedMgr.findTrainByID(id);
            if (t) { Utils::printDivider(); t->display(); }
            else     Utils::printError("Train not found.");
        }
        Utils::pressEnterToContinue();
    }
}

// 2. Passenger Management
void menuPassengerManagement() {
    while (true) {
        Utils::printHeader("2. PASSENGER MANAGEMENT");
        std::cout << "  [1] Add Passenger\n"
                  << "  [2] Search Passenger by ID\n"
                  << "  [3] Delete Passenger\n"
                  << "  [4] Display All Passengers\n"
                  << "  [0] Back\n";
        int ch = Utils::getIntInput("Choice: ");
        if (ch == 0 || ch == -1) break;

        if (ch == 1) {
            Utils::printHeader("ADD PASSENGER");
            int    pid    = Utils::getIntInput("Passenger ID: ");
            std::string nm     = Utils::getStringInput("Name: ");
            int    age    = Utils::getIntInput("Age: ");
            char   gender = Utils::getCharInput("Gender (M/F/O): ");
            std::string ticket = Utils::getStringInput("Ticket Number: ");
            int    tid    = Utils::getIntInput("Train ID: ");
            Passenger p(pid, nm, age, gender, ticket, tid);
            schedMgr.addPassenger(p);
            ticketMgr.insertTicket(ticket, pid);

        } else if (ch == 2) {
            int id = Utils::getIntInput("Passenger ID: ");
            Passenger* p = schedMgr.findPassengerByID(id);
            if (p) { Utils::printDivider(); p->display(); }
            else     Utils::printError("Passenger not found.");

        } else if (ch == 3) {
            int id = Utils::getIntInput("Passenger ID to delete: ");
            Passenger* p = schedMgr.findPassengerByID(id);
            if (p) ticketMgr.deleteTicket(p->ticketNumber);
            schedMgr.deletePassenger(id);

        } else if (ch == 4) {
            schedMgr.displayAllPassengers();
        }
        Utils::pressEnterToContinue();
    }
}

// 3. Train Scheduling (Sort)
void menuScheduling() {
    while (true) {
        Utils::printHeader("3. TRAIN SCHEDULING & SORTING");
        std::cout << "  [1] Merge Sort by Departure Time\n"
                  << "  [2] Merge Sort by Priority\n"
                  << "  [3] Quick Sort by Arrival Time\n"
                  << "  [4] Quick Sort by Seat Availability\n"
                  << "  [5] Display Current Order\n"
                  << "  [0] Back\n";
        int ch = Utils::getIntInput("Choice: ");
        if (ch == 0 || ch == -1) break;

        if      (ch == 1) { schedMgr.sortTrains_Merge(SortKey::DEPARTURE_TIME);  schedMgr.displayAllTrains(); }
        else if (ch == 2) { schedMgr.sortTrains_Merge(SortKey::PRIORITY);         schedMgr.displayAllTrains(); }
        else if (ch == 3) { schedMgr.sortTrains_Quick(SortKey::ARRIVAL_TIME);     schedMgr.displayAllTrains(); }
        else if (ch == 4) { schedMgr.sortTrains_Quick(SortKey::SEAT_AVAILABILITY);schedMgr.displayAllTrains(); }
        else if (ch == 5) { schedMgr.displayAllTrains(); }
        Utils::pressEnterToContinue();
    }
}

// 4. Search Records
void menuSearch() {
    while (true) {
        Utils::printHeader("4. SEARCH RECORDS");
        std::cout << "  [1] Linear Search – Train by ID\n"
                  << "  [2] Linear Search – Passenger by ID\n"
                  << "  [3] Binary Search – Train by ID\n"
                  << "  [4] Binary Search – Passenger by ID\n"
                  << "  [0] Back\n";
        int ch = Utils::getIntInput("Choice: ");
        if (ch == 0 || ch == -1) break;

        if (ch == 1 || ch == 3) {
            int id = Utils::getIntInput("Train ID to search: ");
            int idx = (ch == 1) ? schedMgr.linearSearchTrain(id)
                                : schedMgr.binarySearchTrain(id);
            if (idx >= 0) {
                Utils::printSuccess("Train FOUND at index " + std::to_string(idx));
                schedMgr.getTrains()[idx].display();
            } else {
                Utils::printError("Train NOT FOUND.");
            }
        } else if (ch == 2 || ch == 4) {
            int id = Utils::getIntInput("Passenger ID to search: ");
            int idx = (ch == 2) ? schedMgr.linearSearchPassenger(id)
                                : schedMgr.binarySearchPassenger(id);
            if (idx >= 0) {
                Utils::printSuccess("Passenger FOUND at index " + std::to_string(idx));
                schedMgr.getPassengers()[idx].display();
            } else {
                Utils::printError("Passenger NOT FOUND.");
            }
        }
        Utils::pressEnterToContinue();
    }
}

// 5. Undo Operations
void menuUndo() {
    while (true) {
        Utils::printHeader("5. UNDO OPERATIONS (STACK)");
        std::cout << "  [1] Undo Last Operation\n"
                  << "  [2] View Undo Stack\n"
                  << "  [0] Back\n";
        int ch = Utils::getIntInput("Choice: ");
        if (ch == 0 || ch == -1) break;
        if (ch == 1) schedMgr.undoLastOperation();
        if (ch == 2) schedMgr.displayUndoStack();
        Utils::pressEnterToContinue();
    }
}

// 6. Arrival Queue
void menuArrivalQueue() {
    while (true) {
        Utils::printHeader("6. ARRIVAL QUEUE (FIFO)");
        std::cout << "  [1] Enqueue Train for Arrival\n"
                  << "  [2] Process Next Arrival\n"
                  << "  [3] Display Arrival Queue\n"
                  << "  [0] Back\n";
        int ch = Utils::getIntInput("Choice: ");
        if (ch == 0 || ch == -1) break;

        if (ch == 1) {
            int id = Utils::getIntInput("Train ID to enqueue: ");
            Train* t = schedMgr.findTrainByID(id);
            if (t) schedMgr.enqueueArrival(*t);
            else   Utils::printError("Train not found.");
        } else if (ch == 2) {
            schedMgr.processArrival();
        } else if (ch == 3) {
            schedMgr.displayArrivalQueue();
        }
        Utils::pressEnterToContinue();
    }
}

// 7. Departure Queue
void menuDepartureQueue() {
    while (true) {
        Utils::printHeader("7. DEPARTURE QUEUE (FIFO)");
        std::cout << "  [1] Enqueue Train for Departure\n"
                  << "  [2] Process Next Departure\n"
                  << "  [3] Display Departure Queue\n"
                  << "  [0] Back\n";
        int ch = Utils::getIntInput("Choice: ");
        if (ch == 0 || ch == -1) break;

        if (ch == 1) {
            int id = Utils::getIntInput("Train ID to enqueue: ");
            Train* t = schedMgr.findTrainByID(id);
            if (t) schedMgr.enqueueDeparture(*t);
            else   Utils::printError("Train not found.");
        } else if (ch == 2) {
            schedMgr.processDeparture();
        } else if (ch == 3) {
            schedMgr.displayDepartureQueue();
        }
        Utils::pressEnterToContinue();
    }
}

// 8. Railway Database (BST)
void menuBST() {
    while (true) {
        Utils::printHeader("8. RAILWAY DATABASE (BST)");
        std::cout << "  [1] Insert Train ID in BST\n"
                  << "  [2] Delete Train ID from BST\n"
                  << "  [3] Search Train ID in BST\n"
                  << "  [4] Display Train BST (all traversals)\n"
                  << "  [5] Insert Station ID in BST\n"
                  << "  [6] Display Station BST\n"
                  << "  [7] Display Network Graph\n"
                  << "  [0] Back\n";
        int ch = Utils::getIntInput("Choice: ");
        if (ch == 0 || ch == -1) break;

        if (ch == 1) {
            int id = Utils::getIntInput("Train ID: ");
            network.insertTrainID(id);
            Utils::printSuccess("Inserted " + std::to_string(id) + " in Train BST.");
        } else if (ch == 2) {
            int id = Utils::getIntInput("Train ID to delete: ");
            network.removeTrainID(id);
            Utils::printSuccess("Removed from BST.");
        } else if (ch == 3) {
            int id = Utils::getIntInput("Train ID to search: ");
            bool found = network.searchTrainID(id);
            if (found) Utils::printSuccess("Train ID " + std::to_string(id) + " FOUND in BST.");
            else       Utils::printError  ("Train ID " + std::to_string(id) + " NOT FOUND.");
        } else if (ch == 4) {
            network.displayTrainBST();
        } else if (ch == 5) {
            int id = Utils::getIntInput("Station ID: ");
            network.insertStationID(id);
            Utils::printSuccess("Inserted in Station BST.");
        } else if (ch == 6) {
            network.displayStationBST();
        } else if (ch == 7) {
            network.displayGraph();
        }
        Utils::pressEnterToContinue();
    }
}

// 9. Route Optimization
void menuRouteOptimization() {
    RouteOptimizer optimizer(network);

    while (true) {
        Utils::printHeader("9. ROUTE OPTIMIZATION");
        std::cout << "  Available Stations: Mumbai, Pune, Nashik, Delhi, Agra,\n"
                  << "                      Jaipur, Kolkata, Chennai, Hyderabad, Bengaluru\n\n"
                  << "  [1] BFS       – Minimum Stops Route\n"
                  << "  [2] DFS       – All Possible Routes\n"
                  << "  [3] Dijkstra  – Shortest Distance Route\n"
                  << "  [4] Dijkstra  – Minimum Travel Time Route\n"
                  << "  [5] Display Full Network Graph\n"
                  << "  [0] Back\n";
        int ch = Utils::getIntInput("Choice: ");
        if (ch == 0 || ch == -1) break;

        if (ch >= 1 && ch <= 4) {
            std::string src = Utils::getStringInput("Source Station     : ");
            std::string dst = Utils::getStringInput("Destination Station: ");

            if (ch == 1) {
                Utils::showComplexityInfo("BFS", "O(V + E)", "O(V)");
                auto r = optimizer.bfs(src, dst);
                RouteOptimizer::displayResult(r);

            } else if (ch == 2) {
                Utils::showComplexityInfo("DFS", "O(V + E)", "O(V)");
                auto paths = optimizer.dfs(src, dst);
                RouteOptimizer::displayAllPaths(paths);

            } else if (ch == 3) {
                Utils::showComplexityInfo("Dijkstra (Distance)", "O((V+E) log V)", "O(V)");
                auto r = optimizer.dijkstraByDistance(src, dst);
                RouteOptimizer::displayResult(r);
                // Record usage
                if (r.found && r.path.size() >= 2)
                    network.recordRouteUsage(r.path[0], r.path[1]);

            } else if (ch == 4) {
                Utils::showComplexityInfo("Dijkstra (Time)", "O((V+E) log V)", "O(V)");
                auto r = optimizer.dijkstraByTime(src, dst);
                RouteOptimizer::displayResult(r);
            }
        } else if (ch == 5) {
            network.displayGraph();
        }
        Utils::pressEnterToContinue();
    }
}

// 10. Ticket Verification
void menuTicketVerification() {
    while (true) {
        Utils::printHeader("10. TICKET VERIFICATION (HASH TABLE)");
        std::cout << "  [1] Insert Ticket\n"
                  << "  [2] Verify Ticket\n"
                  << "  [3] Lookup Passenger by Ticket\n"
                  << "  [4] Delete Ticket\n"
                  << "  [5] Display Hash Table\n"
                  << "  [6] Display Statistics\n"
                  << "  [0] Back\n";
        int ch = Utils::getIntInput("Choice: ");
        if (ch == 0 || ch == -1) break;

        if (ch == 1) {
            std::string tk  = Utils::getStringInput("Ticket Number: ");
            int pid = Utils::getIntInput("Passenger ID: ");
            ticketMgr.insertTicket(tk, pid);
        } else if (ch == 2) {
            std::string tk = Utils::getStringInput("Ticket Number: ");
            bool valid = ticketMgr.verifyTicket(tk);
            if (valid) Utils::printSuccess("Ticket " + tk + " is VALID.");
            else       Utils::printError  ("Ticket " + tk + " is INVALID or not found.");
        } else if (ch == 3) {
            std::string tk = Utils::getStringInput("Ticket Number: ");
            int pid = ticketMgr.getPassengerID(tk);
            if (pid >= 0) {
                Utils::printSuccess("Ticket belongs to Passenger ID: " + std::to_string(pid));
                Passenger* p = schedMgr.findPassengerByID(pid);
                if (p) p->display();
            } else {
                Utils::printError("Ticket not found.");
            }
        } else if (ch == 4) {
            std::string tk = Utils::getStringInput("Ticket Number: ");
            ticketMgr.deleteTicket(tk);
        } else if (ch == 5) {
            ticketMgr.displayTable();
        } else if (ch == 6) {
            ticketMgr.displayStats();
        }
        Utils::pressEnterToContinue();
    }
}

// 11. Analytics
void menuAnalytics() {
    Utils::printHeader("11. ANALYTICS DASHBOARD");
    Analytics::displayDashboard(
        schedMgr.getTrains(),
        schedMgr.getPassengers(),
        network,
        ticketMgr.getTotalTickets()
    );
    Utils::pressEnterToContinue();
}

// ──────────────────────────────────────────────────────────────────
//  MAIN MENU
// ──────────────────────────────────────────────────────────────────
void printMainMenu() {
    Utils::printHeader("SMART RAILWAY NETWORK SCHEDULING & ROUTE OPTIMIZATION");
    std::cout
        << "  [1]  Train Management\n"
        << "  [2]  Passenger Management\n"
        << "  [3]  Train Scheduling (Sort)\n"
        << "  [4]  Search Records\n"
        << "  [5]  Undo Operations (Stack)\n"
        << "  [6]  Arrival Queue\n"
        << "  [7]  Departure Queue\n"
        << "  [8]  Railway Database (BST)\n"
        << "  [9]  Route Optimization (BFS/DFS/Dijkstra)\n"
        << "  [10] Ticket Verification (Hash Table)\n"
        << "  [11] Analytics Dashboard\n"
        << "  [12] Exit\n";
    Utils::printDivider();
}

// ──────────────────────────────────────────────────────────────────
//  ENTRY POINT
// ──────────────────────────────────────────────────────────────────
int main() {
    std::cout << "\n";
    Utils::printDivider('*', 70);
    std::cout << "   SMART RAILWAY NETWORK SCHEDULING & ROUTE OPTIMIZATION SYSTEM\n";
    std::cout << "                    DSA Project | C++ | Semester II\n";
    Utils::printDivider('*', 70);
    std::cout << "\n  Loading sample data...\n";
    loadSampleData();
    Utils::printSuccess("Sample data loaded. System ready!\n");

    int choice = 0;
    do {
        printMainMenu();
        choice = Utils::getIntInput("Enter option: ");

        switch (choice) {
            case 1:  menuTrainManagement();   break;
            case 2:  menuPassengerManagement();break;
            case 3:  menuScheduling();         break;
            case 4:  menuSearch();             break;
            case 5:  menuUndo();               break;
            case 6:  menuArrivalQueue();       break;
            case 7:  menuDepartureQueue();     break;
            case 8:  menuBST();                break;
            case 9:  menuRouteOptimization();  break;
            case 10: menuTicketVerification(); break;
            case 11: menuAnalytics();          break;
            case 12:
                Utils::printDivider('=', 70);
                std::cout << "  Thank you for using the Railway System. Goodbye!\n";
                Utils::printDivider('=', 70);
                break;
            default:
                Utils::printError("Invalid option. Please choose 1-12.");
        }
    } while (choice != 12 && choice != -1);

    return 0;
}
