const fs = require("fs");
const path = require("path");

/**
 * Event Logger
 * 
 * Logs all events and generates JSON payloads
 */
class EventLogger {
    constructor(logDir = "./logs") {
        this.logDir = logDir;
        this.ensureLogDirectory();
    }

    ensureLogDirectory() {
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }
    }

    /**
     * Convert BigInt values to strings for JSON serialization
     */
    serializeBigInts(obj) {
        if (obj === null || obj === undefined) {
            return obj;
        }
        
        if (typeof obj === "bigint") {
            return obj.toString();
        }
        
        if (Array.isArray(obj)) {
            return obj.map(item => this.serializeBigInts(item));
        }
        
        if (typeof obj === "object") {
            const result = {};
            for (const key in obj) {
                if (obj.hasOwnProperty(key)) {
                    result[key] = this.serializeBigInts(obj[key]);
                }
            }
            return result;
        }
        
        return obj;
    }

    /**
     * Log an event
     */
    log(eventType, data) {
        // Serialize BigInt values to strings
        const serializedData = this.serializeBigInts(data);
        
        const logEntry = {
            eventType,
            data: serializedData,
            timestamp: new Date().toISOString()
        };

        // Write to file
        const logFile = path.join(this.logDir, `${eventType}.jsonl`);
        fs.appendFileSync(logFile, JSON.stringify(logEntry) + "\n");

        // Also write to combined log
        const combinedLog = path.join(this.logDir, "all-events.jsonl");
        fs.appendFileSync(combinedLog, JSON.stringify(logEntry) + "\n");

        return logEntry;
    }

    /**
     * Get all events of a type
     */
    getEvents(eventType) {
        const logFile = path.join(this.logDir, `${eventType}.jsonl`);
        
        if (!fs.existsSync(logFile)) {
            return [];
        }

        const content = fs.readFileSync(logFile, "utf8");
        return content
            .split("\n")
            .filter(line => line.trim())
            .map(line => JSON.parse(line));
    }

    /**
     * Get all events
     */
    getAllEvents() {
        const combinedLog = path.join(this.logDir, "all-events.jsonl");
        
        if (!fs.existsSync(combinedLog)) {
            return [];
        }

        const content = fs.readFileSync(combinedLog, "utf8");
        return content
            .split("\n")
            .filter(line => line.trim())
            .map(line => JSON.parse(line));
    }

    /**
     * Generate summary report
     */
    generateReport() {
        const events = this.getAllEvents();
        const summary = {
            totalEvents: events.length,
            eventsByType: {},
            latestEvents: events.slice(-10)
        };

        events.forEach(event => {
            if (!summary.eventsByType[event.eventType]) {
                summary.eventsByType[event.eventType] = 0;
            }
            summary.eventsByType[event.eventType]++;
        });

        return summary;
    }
}

/**
 * Create logger instance
 */
function createLogger() {
    return new EventLogger();
}

module.exports = { EventLogger, createLogger };

