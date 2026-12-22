#pragma once
#include <string>
#include <vector>
#include <unordered_map>
#include <map>

// ================================================================
//  RailwayNetwork.h
//  Responsibilities:
//    - BST  : Store and query Train IDs / Station IDs
//    - Graph: Adjacency-list graph of stations with edge weights
// ================================================================

// ── BST Node ─────────────────────────────────────────────────────
struct BSTNode {
    int      key;
    BSTNode* left;
    BSTNode* right;
    BSTNode(int k) : key(k), left(nullptr), right(nullptr) {}
};

// ── Graph Edge ────────────────────────────────────────────────────
struct Edge {
    std::string destination;
    int         distanceKm;
    int         travelTimeMin;
    int         usageCount;     // for analytics
};

// ── Binary Search Tree ────────────────────────────────────────────
class BST {
private:
    BSTNode* root;

    BSTNode* insertRec   (BSTNode* node, int key);
    BSTNode* deleteRec   (BSTNode* node, int key);
    BSTNode* minNode     (BSTNode* node);
    bool     searchRec   (BSTNode* node, int key) const;
    void     inorderRec  (BSTNode* node) const;
    void     preorderRec (BSTNode* node) const;
    void     postorderRec(BSTNode* node) const;
    void     destroyRec  (BSTNode* node);
    void     printTreeRec(BSTNode* node, const std::string& prefix, bool isLeft) const;

public:
    BST() : root(nullptr) {}
    ~BST();

    void insert  (int key);
    void remove  (int key);
    bool search  (int key) const;

    void inorder  () const;
    void preorder () const;
    void postorder() const;
    void printTree() const;   // visual tree display
};

// ── Railway Network (Graph + BSTs) ───────────────────────────────
class RailwayNetwork {
private:
    // Adjacency list: stationName → list of edges
    std::unordered_map<std::string, std::vector<Edge>> adjList;

    BST trainBST;    // stores train IDs
    BST stationBST;  // stores station IDs

public:
    // ── Graph Operations ─────────────────────────────────────────
    void addStation  (const std::string& name, int stationID);
    void addEdge     (const std::string& from, const std::string& to,
                      int distKm, int timeMin, bool bidirectional = true);
    void displayGraph() const;
    bool stationExists(const std::string& name) const;

    // ── BST Operations (Train IDs) ────────────────────────────────
    void insertTrainID (int id);
    void removeTrainID (int id);
    bool searchTrainID (int id) const;
    void displayTrainBST()      const;

    // ── BST Operations (Station IDs) ──────────────────────────────
    void insertStationID (int id);
    void removeStationID (int id);
    bool searchStationID (int id) const;
    void displayStationBST()     const;

    // ── Accessors for RouteOptimizer ──────────────────────────────
    const std::unordered_map<std::string, std::vector<Edge>>& getAdjList() const {
        return adjList;
    }

    // ── Edge Usage Analytics ──────────────────────────────────────
    void  recordRouteUsage(const std::string& from, const std::string& to);
    std::pair<std::string,std::string> mostUsedRoute()  const;
    std::pair<std::string,std::string> leastUsedRoute() const;
};
