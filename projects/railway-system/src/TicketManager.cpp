#include "TicketManager.h"
#include "Utils.h"
#include <iostream>
#include <iomanip>

// ================================================================
//  TicketManager.cpp
//  DSA: Hash Table with Separate Chaining
//
//  Hash Function:  djb2 variant  (polynomial rolling hash)
//  Collision Resolution: Chaining (std::list per bucket)
//
//  Average Time Complexity:
//    Insert  : O(1)
//    Search  : O(1)
//    Delete  : O(1)
//  Worst Case (all keys collide): O(n)
//
//  Space Complexity: O(TABLE_SIZE + n)
// ================================================================

TicketManager::TicketManager()
    : table(TABLE_SIZE), totalTickets(0), collisions(0) {}

// ── djb2 hash function ────────────────────────────────────────────
int TicketManager::hashFunction(const std::string& key) const {
    unsigned long hash = 5381;
    for (char c : key) {
        hash = ((hash << 5) + hash) + (unsigned char)c;  // hash * 33 + c
    }
    return (int)(hash % TABLE_SIZE);
}

// ── Insert Ticket ─────────────────────────────────────────────────
bool TicketManager::insertTicket(const std::string& ticketNo, int passengerID) {
    int bucket = hashFunction(ticketNo);

    // Check for duplicate
    for (const auto& entry : table[bucket]) {
        if (entry.ticketNumber == ticketNo && entry.active) {
            Utils::printWarning("Ticket " + ticketNo + " already exists.");
            return false;
        }
    }

    // Count collision if bucket non-empty
    if (!table[bucket].empty()) ++collisions;

    table[bucket].emplace_back(ticketNo, passengerID);
    ++totalTickets;
    Utils::printSuccess("Ticket " + ticketNo + " inserted. Bucket: " +
                         std::to_string(bucket));
    return true;
}

// ── Verify Ticket (O(1) avg) ──────────────────────────────────────
bool TicketManager::verifyTicket(const std::string& ticketNo) const {
    int bucket = hashFunction(ticketNo);
    for (const auto& entry : table[bucket]) {
        if (entry.ticketNumber == ticketNo && entry.active) return true;
    }
    return false;
}

// ── Get Passenger ID ──────────────────────────────────────────────
int TicketManager::getPassengerID(const std::string& ticketNo) const {
    int bucket = hashFunction(ticketNo);
    for (const auto& entry : table[bucket]) {
        if (entry.ticketNumber == ticketNo && entry.active)
            return entry.passengerID;
    }
    return -1;
}

// ── Delete Ticket ─────────────────────────────────────────────────
bool TicketManager::deleteTicket(const std::string& ticketNo) {
    int bucket = hashFunction(ticketNo);
    for (auto& entry : table[bucket]) {
        if (entry.ticketNumber == ticketNo && entry.active) {
            entry.active = false;  // soft delete
            --totalTickets;
            Utils::printSuccess("Ticket " + ticketNo + " deleted.");
            return true;
        }
    }
    Utils::printError("Ticket " + ticketNo + " not found.");
    return false;
}

// ── Display Table ─────────────────────────────────────────────────
void TicketManager::displayTable() const {
    Utils::printHeader("HASH TABLE – TICKET RECORDS");
    bool any = false;
    for (int i = 0; i < TABLE_SIZE; ++i) {
        bool haActive = false;
        for (const auto& e : table[i]) if (e.active) { haActive = true; break; }
        if (!haActive) continue;
        any = true;
        std::cout << "  Bucket[" << std::setw(3) << i << "]: ";
        for (const auto& e : table[i]) {
            if (e.active)
                std::cout << "(" << e.ticketNumber
                          << " -> PID:" << e.passengerID << ") ";
        }
        std::cout << "\n";
    }
    if (!any) Utils::printWarning("Hash table is empty.");
}

// ── Statistics ────────────────────────────────────────────────────
void TicketManager::displayStats() const {
    Utils::printHeader("HASH TABLE STATISTICS");
    std::cout << "  Table Size    : " << TABLE_SIZE       << "\n"
              << "  Total Tickets : " << totalTickets     << "\n"
              << "  Collisions    : " << collisions        << "\n"
              << "  Load Factor   : " << std::fixed << std::setprecision(3)
                                      << loadFactor()      << "\n";
    Utils::showComplexityInfo("Hash Table (Chaining)",
                               "O(1) avg | O(n) worst",
                               "O(TABLE_SIZE + n)");
}
