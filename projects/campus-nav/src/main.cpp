#include "ui/CampusWindow.hpp"

#include <string>

int main(int argc, char* argv[]) {
    campus::ui::CampusWindow app;
    if (argc >= 3 && std::string(argv[1]) == "--screenshots") {
        app.captureAllScreenshots(argv[2]);
        return 0;
    }
    app.run();
    return 0;
}
