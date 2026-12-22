#pragma once
#include <string>
#include <vector>
#include <list>

// ================================================================
//  TicketManager.h  –  Hash Table with chaining
//  Maps ticketNumber (string key) → passengerID (int value)
//  O(1) average insert / search / delete
// ================================================================

struct TicketEntry {
    std::string ticketNumber;
    int         passengerID;
    bool        active;   // soft-delete flag

    TicketEntry(const std::string& t, int pid)
        : ticketNumber(t), passengerID(pid), active(true) {}
};

class TicketManager {
private:
    static const int TABLE_SIZE = 101;   // prime for better distribution

    // Separate chaining: each bucket is a linked list
    std::vector<std::list<TicketEntry>> table;

    // ── Hash function ─────────────────────────────────────────────
    int hashFunction(const std::string& key) const;

    int totalTickets;
    int collisions;

public:
    TicketManager();

    // ── Core Operations ───────────────────────────────────────────
    bool insertTicket(const std::string& ticketNo, int passengerID);
    bool verifyTicket(const std::string& ticketNo)  const;
    int  getPassengerID(const std::string& ticketNo) const;  // -1 if not found
    bool deleteTicket(const std::string& ticketNo);

    // ── Diagnostics ───────────────────────────────────────────────
    void displayTable()    const;
    void displayStats()    const;
    int  getCollisions()   const { return collisions; }
    int  getTotalTickets() const { return totalTickets; }
    double loadFactor()    const { return (double)totalTickets / TABLE_SIZE; }
};
