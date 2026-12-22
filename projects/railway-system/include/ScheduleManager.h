#pragma once
#include "Train.h"
#include "Passenger.h"
#include <vector>
#include <stack>
#include <queue>
#include <string>
#include <functional>

// ================================================================
//  ScheduleManager.h
//  Responsibilities:
//    - Train & Passenger CRUD (vectors)
//    - Sorting  : Merge Sort, Quick Sort
//    - Searching: Linear Search, Binary Search
//    - Undo     : Stack of Operations
//    - Queues   : Arrival Queue, Departure Queue (FIFO)
// ================================================================

// ── Undo Operation Record ────────────────────────────────────────
enum class OpType { ADD_TRAIN, DEL_TRAIN, UPDATE_TRAIN,
                    ADD_PASSENGER, DEL_PASSENGER };

struct Operation {
    OpType  type;
    Train   trainSnapshot;       // valid for train ops
    Passenger passengerSnapshot; // valid for passenger ops
    std::string description;
};

// ── Sort Key ─────────────────────────────────────────────────────
enum class SortKey { DEPARTURE_TIME, ARRIVAL_TIME, PRIORITY, SEAT_AVAILABILITY };

class ScheduleManager {
private:
    // ── Storage ──────────────────────────────────────────────────
    std::vector<Train>     trains;
    std::vector<Passenger> passengers;

    // ── Undo Stack ───────────────────────────────────────────────
    std::stack<Operation>  undoStack;

    // ── Arrival / Departure Queues ────────────────────────────────
    std::queue<Train>      arrivalQueue;
    std::queue<Train>      departureQueue;

    // ── Internal sort helpers ─────────────────────────────────────
    void mergeSort (std::vector<Train>& arr, int l, int r,
                    std::function<bool(const Train&, const Train&)> cmp);
    void merge     (std::vector<Train>& arr, int l, int m, int r,
                    std::function<bool(const Train&, const Train&)> cmp);
    int  partition (std::vector<Train>& arr, int l, int r,
                    std::function<bool(const Train&, const Train&)> cmp);
    void quickSort (std::vector<Train>& arr, int l, int r,
                    std::function<bool(const Train&, const Train&)> cmp);

    // ── comparators per SortKey ───────────────────────────────────
    static std::function<bool(const Train&, const Train&)> getComparator(SortKey key);

public:
    // ── Train CRUD ────────────────────────────────────────────────
    void addTrain   (const Train& t);
    bool updateTrain(int id, const Train& updated);
    bool deleteTrain(int id);
    void displayAllTrains() const;
    Train* findTrainByID(int id);

    // ── Passenger CRUD ────────────────────────────────────────────
    void addPassenger   (const Passenger& p);
    bool deletePassenger(int id);
    void displayAllPassengers() const;
    Passenger* findPassengerByID(int id);

    // ── Sorting ───────────────────────────────────────────────────
    void sortTrains_Merge (SortKey key);
    void sortTrains_Quick (SortKey key);

    // ── Searching ─────────────────────────────────────────────────
    int  linearSearchTrain    (int id)   const;     // returns index or -1
    int  linearSearchPassenger(int id)   const;
    int  binarySearchTrain    (int id);              // sorts first if needed
    int  binarySearchPassenger(int id);

    // ── Undo Stack ────────────────────────────────────────────────
    void undoLastOperation();
    void displayUndoStack()  const;

    // ── Arrival / Departure Queue ──────────────────────────────────
    void enqueueArrival  (const Train& t);
    void processArrival  ();
    void displayArrivalQueue()   const;

    void enqueueDeparture(const Train& t);
    void processDeparture();
    void displayDepartureQueue() const;

    // ── Accessors ─────────────────────────────────────────────────
    const std::vector<Train>&     getTrains()     const { return trains; }
    const std::vector<Passenger>& getPassengers() const { return passengers; }

    int trainCount()     const { return (int)trains.size(); }
    int passengerCount() const { return (int)passengers.size(); }
};
