# Hospital OT Scheduling System - Makefile
# Build configuration for C backend with web server

CC = gcc
CFLAGS = -Wall -Wextra -std=c99 -O2
LDFLAGS = -lmicrohttpd -ljson-c -lm -lpthread

# Source files
SOURCES = hospital_system.c web_server.c file_io.c
OBJECTS = $(SOURCES:.c=.o)
TARGET = hospital_server

# Default target
all: $(TARGET)

# Build the main executable
$(TARGET): $(OBJECTS)
	$(CC) $(OBJECTS) -o $(TARGET) $(LDFLAGS)

# Compile source files
%.o: %.c hospital_system.h
	$(CC) $(CFLAGS) -c $< -o $@

# Clean build artifacts
clean:
	rm -f $(OBJECTS) $(TARGET) *.dat *.csv *.log

# Install dependencies (Ubuntu/Debian)
install-deps:
	sudo apt-get update
	sudo apt-get install -y libmicrohttpd-dev libjson-c-dev build-essential

# Install dependencies (CentOS/RHEL)
install-deps-rhel:
	sudo yum install -y libmicrohttpd-devel json-c-devel gcc make

# Install dependencies (macOS with Homebrew)
install-deps-macos:
	brew install libmicrohttpd json-c

# Run the server
run: $(TARGET)
	./$(TARGET)

# Run with debug
debug: $(TARGET)
	gdb ./$(TARGET)

# Run tests (placeholder for future test implementation)
test: $(TARGET)
	@echo "Running basic functionality test..."
	./$(TARGET) &
	sleep 2
	curl -X GET http://localhost:8080/api/status
	pkill -f $(TARGET)

# Create distribution package
dist: clean
	tar -czf hospital_ot_system.tar.gz *.c *.h Makefile README.md

# Help
help:
	@echo "Available targets:"
	@echo "  all           - Build the server"
	@echo "  clean         - Remove build artifacts"
	@echo "  install-deps  - Install dependencies (Ubuntu/Debian)"
	@echo "  install-deps-rhel - Install dependencies (CentOS/RHEL)"
	@echo "  install-deps-macos - Install dependencies (macOS)"
	@echo "  run           - Build and run the server"
	@echo "  debug         - Run with gdb debugger"
	@echo "  test          - Run basic tests"
	@echo "  dist          - Create distribution package"
	@echo "  help          - Show this help"

.PHONY: all clean install-deps install-deps-rhel install-deps-macos run debug test dist help
