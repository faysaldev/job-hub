import winston from "winston";
import "winston-daily-rotate-file";

const production = process.env.NODE_ENV === "production";
// One JSON object per line in production, so log tools can filter by field; plain text in development.
const json = winston.format.combine(winston.format.timestamp(), winston.format.json());
const logFormat = production ? json : winston.format.printf(({ level, message, stack }) =>
  `${level}: ${message}${stack ? `\n${stack}` : ""}`);

const fileTransport = new winston.transports.DailyRotateFile({
  filename: "logs/server-%DATE%.log",
  datePattern: "YYYY-MM-DD",
  zippedArchive: true,
  maxSize: "20m",
  maxFiles: "7d",
  level: "info",
});

const logger = winston.createLogger({
  level: "info",
  format: logFormat,
  transports: [
    new winston.transports.Console({
      format: production ? json : winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
    fileTransport,
  ],
});

export default logger;
