#include "RailwayNetwork.h"
#include "Utils.h"
#include <iostream>
#include <iomanip>
#include <algorithm>
#include <climits>

// ================================================================
//  RailwayNetwork.cpp
//  DSA Implementations:
//    - Binary Search Tree (BST) insert/delete/search/traversals
//    - Graph (Adjacency List) with weighted edges
// ================================================================

// ──────────────────────────────────────────────────────────────────
//  BST Implementation
// ──────────────────────────────────────────────────────────────────

BST::~BST() { destroyRec(root); }

void BST::destroyRec(BSTNode* node) {
    if (!node) return;
    destroyRec(node->left);
    destroyRec(node->right);
    delete node;
}

BSTNode* BST::insertRec(BSTNode* node, int key) {
    if (!node) return new BSTNode(key);
    if      (key < node->key) node->left  = insertRec(node->left,  key);
    else if (key > node->key) node->right = insertRec(node->right, key);
    // Duplicate keys are ignored
    return node;
}

void BST::insert(int key) { root = insertRec(root, key); }

BSTNode* BST::minNode(BSTNode* node) {
    while (node->left) node = node->left;
    return node;
}

BSTNode* BST::deleteRec(BSTNode* node, int key) {
    if (!node) return nullptr;
    if      (key < node->key) node->left  = deleteRec(node->left,  key);
    else if (key > node->key) node->right = deleteRec(node->right, key);
    else {
        // Node to delete found
        if (!node->left) {
            BSTNode* tmp = node->right;
            delete node;
            return tmp;
        } else if (!node->right) {
            BSTNode* tmp = node->left;
            delete node;
            return tmp;
        }
        // Two children: replace with in-order successor
        BSTNode* succ = minNode(node->right);
        node->key  = succ->key;
        node->right = deleteRec(node->right, succ->key);
    }
    return node;
}

void BST::remove(int key) { root = deleteRec(root, key); }

bool BST::searchRec(BSTNode* node, int key) const {
    if (!node)           return false;
    if (key == node->key) return true;
    if (key <  node->key) return searchRec(node->left,  key);
    return searchRec(node->right, key);
}

bool BST::search(int key) const { return searchRec(root, key); }

void BST::inorderRec(BSTNode* node) const {
    if (!node) return;
    inorderRec(node->left);
    std::cout << "  " << node->key;
    inorderRec(node->right);
}

void BST::preorderRec(BSTNode* node) const {
    if (!node) return;
    std::cout << "  " << node->key;
    preorderRec(node->left);
    preorderRec(node->right);
}

void BST::postorderRec(BSTNode* node) const {
    if (!node) return;
    postorderRec(node->left);
    postorderRec(node->right);
    std::cout << "  " << node->key;
}

void BST::inorder()   const { inorderRec(root);   std::cout << "\n"; }
void BST::preorder()  const { preorderRec(root);  std::cout << "\n"; }
void BST::postorder() const { postorderRec(root); std::cout << "\n"; }

void BST::printTreeRec(BSTNode* node, const std::string& prefix, bool isLeft) const {
    if (!node) return;
    std::cout << prefix;
    std::cout << (isLeft ? "├──" : "└──");
    std::cout << " " << node->key << "\n";
    printTreeRec(node->left,  prefix + (isLeft ? "│   " : "    "), true);
    printTreeRec(node->right, prefix + (isLeft ? "│   " : "    "), false);
}

void BST::printTree() const {
    if (!root) { std::cout << "  (empty tree)\n"; return; }
    std::cout << "  " << root->key << "\n";
    printTreeRec(root->left,  "  ", true);
    printTreeRec(root->right, "  ", false);
}

// ──────────────────────────────────────────────────────────────────
//  RailwayNetwork – Graph Operations
// ──────────────────────────────────────────────────────────────────

void RailwayNetwork::addStation(const std::string& name, int stationID) {
    if (adjList.find(name) == adjList.end()) {
        adjList[name] = {};
        stationBST.insert(stationID);
        Utils::printSuccess("Station added: " + name);
    } else {
        Utils::printWarning("Station already exists: " + name);
    }
}

void RailwayNetwork::addEdge(const std::string& from, const std::string& to,
                              int distKm, int timeMin, bool bidirectional) {
    // Ensure both stations exist
    if (adjList.find(from) == adjList.end()) adjList[from] = {};
    if (adjList.find(to)   == adjList.end()) adjList[to]   = {};

    // Forward edge
    adjList[from].push_back({to, distKm, timeMin, 0});

    // Reverse edge if bidirectional
    if (bidirectional) {
        adjList[to].push_back({from, distKm, timeMin, 0});
    }
}

bool RailwayNetwork::stationExists(const std::string& name) const {
    return adjList.count(name) > 0;
}

void RailwayNetwork::displayGraph() const {
    Utils::printHeader("RAILWAY NETWORK GRAPH");
    if (adjList.empty()) {
        Utils::printWarning("Graph is empty."); return;
    }
    for (const auto& [station, edges] : adjList) {
        std::cout << "\n  [" << station << "]\n";
        for (const auto& e : edges) {
            std::cout << "    |---> " << std::left << std::setw(20) << e.destination
                      << " | " << std::setw(5) << e.distanceKm << " km"
                      << " | " << std::setw(5) << e.travelTimeMin << " min\n";
        }
    }
}

// ──────────────────────────────────────────────────────────────────
//  BST wrappers – Train IDs
// ──────────────────────────────────────────────────────────────────
void RailwayNetwork::insertTrainID(int id)  { trainBST.insert(id); }
void RailwayNetwork::removeTrainID(int id)  { trainBST.remove(id); }
bool RailwayNetwork::searchTrainID(int id) const { return trainBST.search(id); }

void RailwayNetwork::displayTrainBST() const {
    Utils::printHeader("TRAIN ID BST");
    std::cout << "  Inorder   (sorted): "; trainBST.inorder();
    std::cout << "  Preorder           : "; trainBST.preorder();
    std::cout << "  Postorder          : "; trainBST.postorder();
    std::cout << "\n  Tree Structure:\n";
    trainBST.printTree();
}

// ──────────────────────────────────────────────────────────────────
//  BST wrappers – Station IDs
// ──────────────────────────────────────────────────────────────────
void RailwayNetwork::insertStationID(int id)  { stationBST.insert(id); }
void RailwayNetwork::removeStationID(int id)  { stationBST.remove(id); }
bool RailwayNetwork::searchStationID(int id) const { return stationBST.search(id); }

void RailwayNetwork::displayStationBST() const {
    Utils::printHeader("STATION ID BST");
    std::cout << "  Inorder   (sorted): "; stationBST.inorder();
    std::cout << "  Preorder           : "; stationBST.preorder();
    std::cout << "  Postorder          : "; stationBST.postorder();
    std::cout << "\n  Tree Structure:\n";
    stationBST.printTree();
}

// ──────────────────────────────────────────────────────────────────
//  Analytics Helpers
// ──────────────────────────────────────────────────────────────────
void RailwayNetwork::recordRouteUsage(const std::string& from, const std::string& to) {
    auto it = adjList.find(from);
    if (it == adjList.end()) return;
    for (auto& e : it->second) {
        if (e.destination == to) { e.usageCount++; return; }
    }
}

std::pair<std::string,std::string> RailwayNetwork::mostUsedRoute() const {
    int best = -1;
    std::pair<std::string,std::string> result = {"N/A", "N/A"};
    for (const auto& [from, edges] : adjList) {
        for (const auto& e : edges) {
            if (e.usageCount > best) {
                best = e.usageCount;
                result = {from, e.destination};
            }
        }
    }
    return result;
}

std::pair<std::string,std::string> RailwayNetwork::leastUsedRoute() const {
    int worst = INT_MAX;
    std::pair<std::string,std::string> result = {"N/A", "N/A"};
    for (const auto& [from, edges] : adjList) {
        for (const auto& e : edges) {
            if (e.usageCount < worst) {
                worst = e.usageCount;
                result = {from, e.destination};
            }
        }
    }
    return result;
}
