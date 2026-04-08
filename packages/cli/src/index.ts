#!/usr/bin/env node

import { Command } from "commander";
import { config } from "dotenv";
import { createServeCommand } from "./commands/index.js";

// Load environment variables from .env file
config();

const program = new Command()
  .name("tack")
  .description("Web-based file explorer for object storage")
  .version("0.1.0");

// Register commands
program.addCommand(createServeCommand());

// Default command is serve
program.action(() => {
  program.outputHelp();
});

// Parse arguments
program.parse();
