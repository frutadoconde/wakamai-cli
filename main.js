#!/usr/bin/env node

import path from 'path';
import fs from 'fs';
import { stdout } from 'node:process';
import { Command } from 'commander';
import { fromPath } from '@wakamai-fondue/engine';
import packageJson from './package.json' with { type: 'json' };

const program = new Command();

program
    .name('wakamai-cli')
    .description('CLI wrapper for Wakamai Fondue')
    .version(packageJson.version)
    .arguments('<file>')

program
    .command('css <file>')
    .description('Generate CSS')
    .option('-e, --no-features', 'Exclude font features in stylesheet')
    .option('-u, --no-unicode', 'Exclude unicode range')
    .option('-f, --no-fontface', 'Exclude font face statements')
    .option('-v, --no-variables', 'Exclude font variables')
    .option('-w, --write', 'Write stylesheet to CSS file')
    .action(async (file, options) => {
        const fondue = await loadFont(file);
        const content = fondue.stylesheet({
            include: {
                fontFace: options.fontface,
                fontFaceUnicodeRange: options.unicode,
                features: options.features,
                variables: options.variables
            }
        })
        try {
            if (options.write) {
                let ext = '.css';
                let fileName = './' + fondue.name(1).replace(/\s+/g, '_') + ext;
                let i = 0;
                writeFile(i + 1, fileName, content, fondue, ext);
            } else {
                stdout.write(content);
            }
        } catch (e) {
            console.error('error: File not found or filesystem error.');
            program.outputHelp();
        }
    })

program
    .command('json <file>')
    .description('Dump info about font in JSON format')
    .option('-w, --write', 'Write stylesheet to JSON file')
    .action(async function (file, options) {
        const fondue = await loadFont(file);
        const content = JSON.stringify(fondue.summary, null, 4);
        try {
            if (options.write) {
                let ext = '.json'
                let fileName = './' + fondue.name(1).replace(/\s+/g, '_') + ext;
                let i = 0;
                writeFile(i + 1, fileName, content, fondue, ext);
            }
            else {
                stdout.write(JSON.stringify(content, null, 4));
            }
        } catch (e) {
            console.error(e);
            program.outputHelp();
        }
    })

program.exitOverride((err) => {
    if (
        err.code === 'commander.missingArgument' ||
        err.code === 'commander.unknownOption'
    ) {
        program.outputHelp();
    }
    process.exitCode = 0;
});

program.parse(process.argv);

function writeFile(i, fileName, content, fondue, ext) {
    fs.writeFile(fileName, content, { flag: "wx" }, err=> {
        if (err) {
            if (err.code === 'EEXIST') {
                fileName = './' + fondue.name(1).replace(/\s+/g, '_') + '(' + i + ')' + ext;
                writeFile(i + 1, fileName, content, fondue, ext);
            } else {
                console.error(err.message);
            }
        } else {
            console.log(`File written successfully: ${fileName}`);
        }
    })
}

async function loadFont(file) {
    const inputPath = path.normalize(file);
    if (fs.existsSync(inputPath)) {
        try {
            return await fromPath(inputPath);
        } catch (err) {
            console.error(err);
        }
    } else {
        process.exitCode = 0;
    }
}