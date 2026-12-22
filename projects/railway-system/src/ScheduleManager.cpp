#include "ScheduleManager.h"
#include "Utils.h"
#include <iostream>
#include <algorithm>
#include <chrono>
#include <iomanip>

// ================================================================
//  ScheduleManager.cpp
//  DSA Implementations:
//    - Merge Sort  (O(n log n) time, O(n) space)
//    - Quick Sort  (O(n log n) avg time, O(log n) space)
//    - Linear Search  (O(n) time, O(1) space)
//    - Binary Search  (O(log n) time, O(1) space)
//    - Stack  for Undo (Push/Pop/Peek)
//    - Queue  for Arrivals/Departures (FIFO)
// ================================================================

// ──────────────────────────────────────────────────────────────────
//  COMPARATORS
// ──────────────────────────────────────────────────────────────────
std::function<bool(const Train&, const Train&)>
ScheduleManager::getComparator(SortKey key) {
    switch (key) {
        case SortKey::DEPARTURE_TIME:
            return [](const Train& a, const Train& b) {
                return Utils::timeIsBefore(a.departureTime, b.departureTime);
            };
        case SortKey::ARRIVAL_TIME:
            return [](const Train& a, const Train& b) {
                return Utils::timeIsBefore(a.arrivalTime, b.arrivalTime);
            };
        case SortKey::PRIORITY:
            return [](const Train& a, const Train& b) {
                return a.priority < b.priority;  // 1=High comes first
            };
        case SortKey::SEAT_AVAILABILITY:
            return [](const Train& a, const Train& b) {
                return a.availableSeats > b.availableSeats; // most available first
            };
        default:
            return [](const Train& a, const Train& b) {
                return a.trainID < b.trainID;
            };
    }
}

// ──────────────────────────────────────────────────────────────────
//  MERGE SORT  –  O(n log n) time, O(n) auxiliary space
// ──────────────────────────────────────────────────────────────────
void ScheduleManager::merge(std::vector<Train>& arr, int l, int m, int r,
                             std::function<bool(const Train&, const Train&)> cmp) {
    std::vector<Train> left (arr.begin() + l, arr.begin() + m + 1);
    std::vector<Train> right(arr.begin() + m + 1, arr.begin() + r + 1);

    int i = 0, j = 0, k = l;
    while (i < (int)left.size() && j < (int)right.size()) {
        if (cmp(left[i], right[j])) arr[k++] = left[i++];
        else                         arr[k++] = right[j++];
    }
    while (i < (int)left.size())  arr[k++] = left[i++];
    while (j < (int)right.size()) arr[k++] = right[j++];
}

void ScheduleManager::mergeSort(std::vector<Train>& arr, int l, int r,
                                 std::function<bool(const Train&, const Train&)> cmp) {
    if (l >= r) return;
    int m = l + (r - l) / 2;
    mergeSort(arr, l, m, cmp);
    mergeSort(arr, m + 1, r, cmp);
    merge(arr, l, m, r, cmp);
}

void ScheduleManager::sortTrains_Merge(SortKey key) {
    if (trains.empty()) { Utils::printWarning("No trains to sort."); return; }
    auto cmp = getComparator(key);
    auto start = std::chrono::high_resolution_clock::now();
    mergeSort(trains, 0, (int)trains.size() - 1, cmp);
    auto end = std::chrono::high_resolution_clock::now();
    double us = std::chrono::duration<double, std::micro>(end - start).count();
    Utils::printSuccess("Merge Sort complete.");
    Utils::showComplexityInfo("Merge Sort",
                               "O(n log n) — Best/Average/Worst",
                               "O(n) auxiliary");
    std::cout << "  Execution time: " << std::fixed << std::setprecision(3)
              << us << " microseconds\n";
}

// ──────────────────────────────────────────────────────────────────
//  QUICK SORT  –  O(n log n) avg, O(n²) worst, O(log n) stack space
// ──────────────────────────────────────────────────────────────────
int ScheduleManager::partition(std::vector<Train>& arr, int l, int r,
                                std::function<bool(const Train&, const Train&)> cmp) {
    Train pivot = arr[r];
    int i = l - 1;
    for (int j = l; j < r; ++j) {
        if (cmp(arr[j], pivot)) {
            ++i;
            std::swap(arr[i], arr[j]);
        }
    }
    std::swap(arr[i + 1], arr[r]);
    return i + 1;
}

void ScheduleManager::quickSort(std::vector<Train>& arr, int l, int r,
                                 std::function<bool(const Train&, const Train&)> cmp) {
    if (l < r) {
        int pi = partition(arr, l, r, cmp);
        quickSort(arr, l, pi - 1, cmp);
        quickSort(arr, pi + 1, r, cmp);
    }
}

void ScheduleManager::sortTrains_Quick(SortKey key) {
    if (trains.empty()) { Utils::printWarning("No trains to sort."); return; }
    auto cmp = getComparator(key);
    auto start = std::chrono::high_resolution_clock::now();
    quickSort(trains, 0, (int)trains.size() - 1, cmp);
    auto end = std::chrono::high_resolution_clock::now();
    double us = std::chrono::duration<double, std::micro>(end - start).count();
    Utils::printSuccess("Quick Sort complete.");
    Utils::showComplexityInfo("Quick Sort",
                               "O(n log n) avg | O(n²) worst",
                               "O(log n) call stack");
    std::cout << "  Execution time: " << std::fixed << std::setprecision(3)
              << us << " microseconds\n";
}

// ──────────────────────────────────────────────────────────────────
//  LINEAR SEARCH  –  O(n) time, O(1) space
// ──────────────────────────────────────────────────────────────────
int ScheduleManager::linearSearchTrain(int id) const {
    auto start = std::chrono::high_resolution_clock::now();
    for (int i = 0; i < (int)trains.size(); ++i) {
        if (trains[i].trainID == id) {
            auto end = std::chrono::high_resolution_clock::now();
            double us = std::chrono::duration<double, std::micro>(end - start).count();
            Utils::showComplexityInfo("Linear Search", "O(n)", "O(1)");
            std::cout << "  Search time: " << us << " µs\n";
            return i;
        }
    }
    auto end = std::chrono::high_resolution_clock::now();
    double us = std::chrono::duration<double, std::micro>(end - start).count();
    Utils::showComplexityInfo("Linear Search", "O(n)", "O(1)");
    std::cout << "  Search time: " << us << " µs\n";
    return -1;
}

int ScheduleManager::linearSearchPassenger(int id) const {
    for (int i = 0; i < (int)passengers.size(); ++i) {
        if (passengers[i].passengerID == id) return i;
    }
    return -1;
}

// ──────────────────────────────────────────────────────────────────
//  BINARY SEARCH  –  O(log n) time, O(1) space  (requires sorted data)
// ──────────────────────────────────────────────────────────────────
int ScheduleManager::binarySearchTrain(int id) {
    // Sort by trainID first
    std::sort(trains.begin(), trains.end(),
              [](const Train& a, const Train& b){ return a.trainID < b.trainID; });

    auto start = std::chrono::high_resolution_clock::now();
    int lo = 0, hi = (int)trains.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if      (trains[mid].trainID == id) {
            auto end = std::chrono::high_resolution_clock::now();
            double us = std::chrono::duration<double, std::micro>(end - start).count();
            Utils::showComplexityInfo("Binary Search", "O(log n)", "O(1)");
            std::cout << "  Search time: " << us << " µs\n";
            return mid;
        }
        else if (trains[mid].trainID <  id) lo = mid + 1;
        else                                 hi = mid - 1;
    }
    auto end = std::chrono::high_resolution_clock::now();
    double us = std::chrono::duration<double, std::micro>(end - start).count();
    Utils::showComplexityInfo("Binary Search", "O(log n)", "O(1)");
    std::cout << "  Search time: " << us << " µs\n";
    return -1;
}

int ScheduleManager::binarySearchPassenger(int id) {
    std::sort(passengers.begin(), passengers.end(),
              [](const Passenger& a, const Passenger& b){
                  return a.passengerID < b.passengerID; });
    int lo = 0, hi = (int)passengers.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if      (passengers[mid].passengerID == id) return mid;
        else if (passengers[mid].passengerID <  id) lo = mid + 1;
        else                                         hi = mid - 1;
    }
    return -1;
}

// ──────────────────────────────────────────────────────────────────
//  TRAIN CRUD
// ──────────────────────────────────────────────────────────────────
void ScheduleManager::addTrain(const Train& t) {
    trains.push_back(t);
    // Push undo record
    Operation op;
    op.type          = OpType::ADD_TRAIN;
    op.trainSnapshot = t;
    op.description   = "Added Train ID " + std::to_string(t.trainID) + " - " + t.name;
    undoStack.push(op);
    Utils::printSuccess("Train added: " + t.name);
}

bool ScheduleManager::updateTrain(int id, const Train& updated) {
    for (auto& t : trains) {
        if (t.trainID == id) {
            // Push undo with old snapshot
            Operation op;
            op.type          = OpType::UPDATE_TRAIN;
            op.trainSnapshot = t;   // save old
            op.description   = "Updated Train ID " + std::to_string(id);
            undoStack.push(op);
            t = updated;
            t.trainID = id;         // preserve ID
            Utils::printSuccess("Train updated.");
            return true;
        }
    }
    Utils::printError("Train ID " + std::to_string(id) + " not found.");
    return false;
}

bool ScheduleManager::deleteTrain(int id) {
    for (auto it = trains.begin(); it != trains.end(); ++it) {
        if (it->trainID == id) {
            Operation op;
            op.type          = OpType::DEL_TRAIN;
            op.trainSnapshot = *it;
            op.description   = "Deleted Train ID " + std::to_string(id) + " - " + it->name;
            undoStack.push(op);
            trains.erase(it);
            Utils::printSuccess("Train deleted.");
            return true;
        }
    }
    Utils::printError("Train ID " + std::to_string(id) + " not found.");
    return false;
}

void ScheduleManager::displayAllTrains() const {
    if (trains.empty()) {
        Utils::printWarning("No trains in the system.");
        return;
    }
    std::cout << "\n  Total Trains: " << trains.size() << "\n";
    Utils::printDivider('-', 70);
    for (const auto& t : trains) {
        t.display();
        Utils::printDivider('-', 70);
    }
}

Train* ScheduleManager::findTrainByID(int id) {
    for (auto& t : trains)
        if (t.trainID == id) return &t;
    return nullptr;
}

// ──────────────────────────────────────────────────────────────────
//  PASSENGER CRUD
// ──────────────────────────────────────────────────────────────────
void ScheduleManager::addPassenger(const Passenger& p) {
    passengers.push_back(p);
    Operation op;
    op.type              = OpType::ADD_PASSENGER;
    op.passengerSnapshot = p;
    op.description       = "Added Passenger ID " + std::to_string(p.passengerID);
    undoStack.push(op);
    Utils::printSuccess("Passenger added: " + p.name);
}

bool ScheduleManager::deletePassenger(int id) {
    for (auto it = passengers.begin(); it != passengers.end(); ++it) {
        if (it->passengerID == id) {
            Operation op;
            op.type              = OpType::DEL_PASSENGER;
            op.passengerSnapshot = *it;
            op.description       = "Deleted Passenger ID " + std::to_string(id);
            undoStack.push(op);
            passengers.erase(it);
            Utils::printSuccess("Passenger deleted.");
            return true;
        }
    }
    Utils::printError("Passenger ID not found.");
    return false;
}

void ScheduleManager::displayAllPassengers() const {
    if (passengers.empty()) {
        Utils::printWarning("No passengers registered.");
        return;
    }
    std::cout << "\n  Total Passengers: " << passengers.size() << "\n";
    Utils::printDivider('-', 70);
    for (const auto& p : passengers) {
        p.display();
        Utils::printDivider('-', 70);
    }
}

Passenger* ScheduleManager::findPassengerByID(int id) {
    for (auto& p : passengers)
        if (p.passengerID == id) return &p;
    return nullptr;
}

// ──────────────────────────────────────────────────────────────────
//  UNDO STACK  –  O(1) push/pop/peek
// ──────────────────────────────────────────────────────────────────
void ScheduleManager::undoLastOperation() {
    if (undoStack.empty()) {
        Utils::printWarning("Nothing to undo.");
        return;
    }

    Operation op = undoStack.top();    // PEEK
    undoStack.pop();                   // POP

    std::cout << "  Undoing: " << op.description << "\n";

    switch (op.type) {
        case OpType::ADD_TRAIN:
            // Undo ADD → remove it
            for (auto it = trains.begin(); it != trains.end(); ++it) {
                if (it->trainID == op.trainSnapshot.trainID) {
                    trains.erase(it);
                    break;
                }
            }
            Utils::printSuccess("Undo: Train removed.");
            break;

        case OpType::DEL_TRAIN:
            // Undo DELETE → restore it
            trains.push_back(op.trainSnapshot);
            Utils::printSuccess("Undo: Train restored.");
            break;

        case OpType::UPDATE_TRAIN:
            // Undo UPDATE → restore old snapshot
            for (auto& t : trains) {
                if (t.trainID == op.trainSnapshot.trainID) {
                    t = op.trainSnapshot;
                    break;
                }
            }
            Utils::printSuccess("Undo: Train reverted to previous state.");
            break;

        case OpType::ADD_PASSENGER:
            for (auto it = passengers.begin(); it != passengers.end(); ++it) {
                if (it->passengerID == op.passengerSnapshot.passengerID) {
                    passengers.erase(it);
                    break;
                }
            }
            Utils::printSuccess("Undo: Passenger removed.");
            break;

        case OpType::DEL_PASSENGER:
            passengers.push_back(op.passengerSnapshot);
            Utils::printSuccess("Undo: Passenger restored.");
            break;
    }
}

void ScheduleManager::displayUndoStack() const {
    if (undoStack.empty()) {
        Utils::printWarning("Undo stack is empty.");
        return;
    }
    // Copy to display (non-destructive)
    std::stack<Operation> temp = undoStack;
    int i = 1;
    std::cout << "  Undo Stack (top first):\n";
    Utils::printDivider('-', 50);
    while (!temp.empty()) {
        std::cout << "  [" << i++ << "] " << temp.top().description << "\n";
        temp.pop();
    }
}

// ──────────────────────────────────────────────────────────────────
//  ARRIVAL QUEUE  –  FIFO  O(1) enqueue/dequeue
// ──────────────────────────────────────────────────────────────────
void ScheduleManager::enqueueArrival(const Train& t) {
    arrivalQueue.push(t);
    Utils::printSuccess("Train " + t.name + " added to arrival queue.");
}

void ScheduleManager::processArrival() {
    if (arrivalQueue.empty()) {
        Utils::printWarning("Arrival queue is empty.");
        return;
    }
    Train front = arrivalQueue.front();  // PEEK front
    arrivalQueue.pop();                  // DEQUEUE
    Utils::printSuccess("Processing arrival: " + front.name
                        + " from " + front.source);
    std::cout << "  Arrived at destination: " << front.destination << "\n";
}

void ScheduleManager::displayArrivalQueue() const {
    if (arrivalQueue.empty()) {
        Utils::printWarning("Arrival queue is empty."); return;
    }
    std::queue<Train> temp = arrivalQueue;
    int pos = 1;
    std::cout << "  Trains waiting to arrive:\n";
    Utils::printDivider('-', 50);
    while (!temp.empty()) {
        std::cout << "  [" << pos++ << "] " << temp.front() << "\n";
        temp.pop();
    }
}

// ──────────────────────────────────────────────────────────────────
//  DEPARTURE QUEUE  –  FIFO
// ──────────────────────────────────────────────────────────────────
void ScheduleManager::enqueueDeparture(const Train& t) {
    departureQueue.push(t);
    Utils::printSuccess("Train " + t.name + " added to departure queue.");
}

void ScheduleManager::processDeparture() {
    if (departureQueue.empty()) {
        Utils::printWarning("Departure queue is empty."); return;
    }
    Train front = departureQueue.front();
    departureQueue.pop();
    Utils::printSuccess("Processing departure: " + front.name
                        + " to " + front.destination
                        + " at " + front.departureTime);
}

void ScheduleManager::displayDepartureQueue() const {
    if (departureQueue.empty()) {
        Utils::printWarning("Departure queue is empty."); return;
    }
    std::queue<Train> temp = departureQueue;
    int pos = 1;
    std::cout << "  Trains ready for departure:\n";
    Utils::printDivider('-', 50);
    while (!temp.empty()) {
        std::cout << "  [" << pos++ << "] " << temp.front() << "\n";
        temp.pop();
    }
}
