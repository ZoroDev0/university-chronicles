#include <iostream>
#include <vector>
#include <queue>
#include <map>
#include <climits>

using namespace std;

typedef pair<int, string> P;

class AirlineSystem {
private:
    map<string, vector<pair<string, int>>> graph;

public:
    
    void addRoute(string from, string to, int cost) {
        graph[from].push_back({to, cost});
        graph[to].push_back({from, cost});
    }

    
    void showAirports() {
        cout << "\nAvailable Airports:\n";
        for (auto airport : graph) {
            cout << "- " << airport.first << endl;
        }
    }

    
    void dijkstra(string source, string destination) {

        if (graph.find(source) == graph.end() || graph.find(destination) == graph.end()) {
            cout << "\nInvalid source or destination airport!\n";
            return;
        }

        map<string, int> distance;
        map<string, string> parent;

        
        for (auto node : graph) {
            distance[node.first] = INT_MAX;
        }

        priority_queue<P, vector<P>, greater<P>> pq;

        distance[source] = 0;
        pq.push({0, source});

        while (!pq.empty()) {

            int currentCost = pq.top().first;
            string currentNode = pq.top().second;
            pq.pop();

            if (currentCost > distance[currentNode]) {
                continue;
            }

            for (auto neighbor : graph[currentNode]) {

                string nextNode = neighbor.first;
                int edgeCost = neighbor.second;

                if (distance[currentNode] + edgeCost < distance[nextNode]) {

                    distance[nextNode] = distance[currentNode] + edgeCost;

                    parent[nextNode] = currentNode;

                    pq.push({distance[nextNode], nextNode});
                }
            }
        }

        
        if (distance[destination] == INT_MAX) {
            cout << "\nNo route found!\n";
            return;
        }

        
        vector<string> path;
        string current = destination;

        while (current != source) {
            path.push_back(current);
            current = parent[current];
        }

        path.push_back(source);

        
        cout << "\n===== BEST ROUTE =====\n";

        for (int i = path.size() - 1; i >= 0; i--) {

            cout << path[i];

            if (i != 0)
                cout << " -> ";
        }

        cout << "\nTotal Cost: " << distance[destination] << endl;
    }
};

int main() {

    AirlineSystem airline;

    
    airline.addRoute("Delhi", "Mumbai", 4);
    airline.addRoute("Delhi", "Chennai", 2);
    airline.addRoute("Chennai", "Mumbai", 1);
    airline.addRoute("Chennai", "Bangalore", 4);
    airline.addRoute("Mumbai", "Bangalore", 2);
    airline.addRoute("Mumbai", "Kolkata", 3);
    airline.addRoute("Bangalore", "Kolkata", 1);

    string source, destination;

    cout << "===== AIRLINE ROUTE FINDER =====\n";

    airline.showAirports();

    cout << "\nEnter Source Airport: ";
    cin >> source;

    cout << "Enter Destination Airport: ";
    cin >> destination;

    airline.dijkstra(source, destination);

    return 0;
}