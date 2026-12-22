CXX      = g++
CXXFLAGS = -std=c++17 -Wall -Wextra -O2 -Iinclude
TARGET   = railway_system
SRCDIR   = src
SOURCES  = $(SRCDIR)/main.cpp \
           $(SRCDIR)/Train.cpp \
           $(SRCDIR)/Passenger.cpp \
           $(SRCDIR)/Station.cpp \
           $(SRCDIR)/ScheduleManager.cpp \
           $(SRCDIR)/RailwayNetwork.cpp \
           $(SRCDIR)/RouteOptimizer.cpp \
           $(SRCDIR)/TicketManager.cpp \
           $(SRCDIR)/Analytics.cpp \
           $(SRCDIR)/Utils.cpp

all: $(TARGET)

$(TARGET): $(SOURCES)
	$(CXX) $(CXXFLAGS) -o $(TARGET) $(SOURCES)
	@echo "Build successful! Run with: ./$(TARGET)"

clean:
	rm -f $(TARGET)

.PHONY: all clean
