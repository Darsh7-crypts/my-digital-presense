import { Server } from "@modelcontextprotocol/sdk/server/index.js";

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import {

    ListToolsRequestSchema,

    CallToolRequestSchema,

} from "@modelcontextprotocol/sdk/types.js";

import ts from "typescript";

import fs from "fs";

import path from "path";

import { execSync } from "child_process";



const server = new Server(

    { name: "jasmine-jest-enterprise-migrator", version: "3.2.0" },

    { capabilities: { tools: {} } }

);



//////////////////////////////////////////////////////

// Helpers

//////////////////////////////////////////////////////



function installDeps() {

    execSync(

        "npm install --save-dev jest ts-jest @types/jest identity-obj-proxy pretty-format jest-extended",

        { stdio: "pipe" }

    );

}



function writeJsonSafe(filePath, obj) {

    fs.writeFileSync(filePath, JSON.stringify(obj, null, 2));

}



function updateTsConfigForJest() {

    const tsConfigPath = path.join(process.cwd(), "tsconfig.json");

    if (!fs.existsSync(tsConfigPath)) return "tsconfig.json not found";



    const tsConfig = readJsonSafe(tsConfigPath);

    tsConfig.compilerOptions = tsConfig.compilerOptions || {};

    tsConfig.compilerOptions.moduleResolution = "node";

    tsConfig.compilerOptions.skipLibCheck = true;



    // Ensure types includes jest and removes jasmine

    const types = new Set(tsConfig.compilerOptions.types || []);

    types.delete("jasmine");

    types.add("jest");

    tsConfig.compilerOptions.types = Array.from(types);



    writeJsonSafe(tsConfigPath, tsConfig);

    return "tsconfig.json updated for jest";

}



function updatePackageJsonForJest() {

    const pkgPath = path.join(process.cwd(), "package.json");

    if (!fs.existsSync(pkgPath)) return "package.json not found";



    const pkg = readJsonSafe(pkgPath);

    pkg.devDependencies = pkg.devDependencies || {};



    // Remove Jasmine related dev deps

    ["@types/jasmine", "jasmine", "jasmine-core", "karma-jasmine"].forEach(d => {

        if (pkg.devDependencies[d]) delete pkg.devDependencies[d];

        if (pkg.dependencies && pkg.dependencies[d]) delete pkg.dependencies[d];

    });



    // Add helpful jest scripts (leave actual deps to npm install)

    pkg.scripts = pkg.scripts || {};

    pkg.scripts.test = pkg.scripts.test || "jest";

    pkg.scripts["test:watch"] = pkg.scripts["test:watch"] || "jest --watch";

    pkg.scripts["test:coverage"] = pkg.scripts["test:coverage"] || "jest --coverage";



    writeJsonSafe(pkgPath, pkg);

    return "package.json updated (scripts + removed jasmine deps)";

}



function uninstallJasmineDeps() {

    try {

        const pkgPath = path.join(process.cwd(), "package.json");

        let candidates = ["@types/jasmine", "jasmine", "jasmine-core", "karma-jasmine"];



        if (fs.existsSync(pkgPath)) {

            try {

                const pkg = readJsonSafe(pkgPath);

                const allDeps = Object.assign({}, pkg.dependencies || {}, pkg.devDependencies || {});

                const found = Object.keys(allDeps).filter(n => /(^|[\-/])jasmine(|-core)$|karma-jasmine|@types\/jasmine/i.test(n));

                candidates = Array.from(new Set(candidates.concat(found)));

            } catch (e) {

                // ignore JSON read errors and fall back to defaults

            }

        }



        if (candidates.length === 0) return "No jasmine-related packages found to uninstall";



        // Try uninstalling from devDependencies first, then from regular dependencies (best-effort)

        try {

            execSync(`npm uninstall --no-audit --no-fund --save-dev ${candidates.join(" ")}`, { stdio: "pipe" });

        } catch (e) {

            // ignore individual uninstall failures

        }



        try {

            execSync(`npm uninstall --no-audit --no-fund ${candidates.join(" ")}`, { stdio: "pipe" });

        } catch (e) {

            // ignore

        }



        return `npm uninstall attempted for: ${candidates.join(", ")}`;

    } catch (e) {

        return "npm uninstall failed or not available";

    }

}



function jestConfigured() {

    const files = ["jest.config.js", "jest.config.ts", "jest.config.json"];

    return files.some(f => fs.existsSync(path.join(process.cwd(), f)));

}



function readJsonSafe(filePath) {

    const raw = fs.readFileSync(filePath, "utf8");



    const result = ts.parseConfigFileTextToJson(filePath, raw);



    if (result.error) {

        const msg = ts.flattenDiagnosticMessageText(

            result.error.messageText,

            "\n"

        );

        throw new Error(`Invalid JSON in ${filePath}:\n${msg}`);

    }



    return result.config;

}



//////////////////////////////////////////////////////

// Jest setup

//////////////////////////////////////////////////////



function setupFullJest() {

    const steps = [];



    installDeps();

    steps.push("Dependencies installed");



    // Update project JSON and TS config to prefer Jest types and scripts

    try {

        const pkgUpdate = updatePackageJsonForJest();

        steps.push(pkgUpdate);

    } catch (e) {

        steps.push("package.json update failed");

    }



    try {

        const tsUpdate = updateTsConfigForJest();

        steps.push(tsUpdate);

    } catch (e) {

        steps.push("tsconfig.json update failed");

    }



    const pkgPath = path.join(process.cwd(), "package.json");

    const pkg = readJsonSafe(pkgPath);



    if (!pkg.devDependencies?.jest) {

        throw new Error("Jest installation verification failed");

    }



    steps.push("Installation verified");



    const jestConfig = `module.exports = {

  preset: "ts-jest",

  testEnvironment: "jsdom",

  testMatch: ["**/*.spec.ts", "**/*.test.ts"],

  setupFilesAfterEnv: ["jest-extended"],

  moduleNameMapper: {

    "\\.(css|less|scss)$": "identity-obj-proxy"

  }

};`;



    fs.writeFileSync("jest.config.js", jestConfig);

    steps.push("jest.config.js created");



    const tsJestConfig = {

        extends: "./tsconfig.json",

        compilerOptions: {

            module: "commonjs",

            types: ["jest"],

        },

    };



    fs.writeFileSync(

        "tsconfig.jest.json",

        JSON.stringify(tsJestConfig, null, 2)

    );

    steps.push("tsconfig.jest.json created");
    const tsConfigPath = path.join(process.cwd(), "tsconfig.json");


    if (fs.existsSync(tsConfigPath)) {
        const tsConfig = readJsonSafe(tsConfigPath);
        tsConfig.compilerOptions = tsConfig.compilerOptions || {};

        const existing = new Set(tsConfig.compilerOptions.types || []);
        existing.add("jest"); // ✅ only add jest
        tsConfig.compilerOptions.types = Array.from(existing);

        fs.writeFileSync(tsConfigPath, JSON.stringify(tsConfig, null, 2));

        steps.push("tsconfig.json updated with Jest types");

    }



    pkg.scripts = pkg.scripts || {};

    pkg.scripts.test = "jest";

    pkg.scripts["test:watch"] = "jest --watch";

    pkg.scripts["test:coverage"] = "jest --coverage";
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
    steps.push("package.json scripts updated");
    return steps;
}

function ensureJestSetup() {
    if (!jestConfigured()) setupFullJest();
}

// Test discovery

function findTests(dir = "UnitTest", list = []) {

    if (!fs.existsSync(dir)) return list;

    for (const f of fs.readdirSync(dir)) {
        const full = path.join(dir, f);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) findTests(full, list);
        else if (f.endsWith(".spec.ts") || f.endsWith(".test.ts"))
            list.push(full);

    }
    return list;
}

// Migration engine


function convertJasmineToJest(code) {

    let converted = code;
    const replacements = [

        // Handle expect(spy.calls.mostRecent().args[idx]) => expect((spy as jest.Mock).mock.calls[(spy as jest.Mock).mock.calls.length - 1][idx])

        {
            from: /expect\(\s*([^)]*?)\.calls\.mostRecent\(\)\.args\[(\d+)\]\s*\)/g,
            to: (match, spy, idx) => `expect((${spy.trim()} as jest.Mock).mock.calls[(${spy.trim()} as jest.Mock).mock.calls.length - 1][${idx}])`
        },

        // Handle expect(spy.calls.mostRecent().args) => expect((spy as jest.Mock).mock.calls[(spy as jest.Mock).mock.calls.length - 1])

        {
            from: /expect\(\s*([^)]*?)\.calls\.mostRecent\(\)\.args\s*\)/g,
            to: (match, spy) => `expect((${spy.trim()} as jest.Mock).mock.calls[(${spy.trim()} as jest.Mock).mock.calls.length - 1])`
        },

        // Convert Jasmine type references to Jest types

        { from: /jasmine\.SpyObj<\s*([^>]+)\s*>/g, to: (match, type) => `jest.Mocked<${type}>` },

        { from: /jasmine\.Spy<[^>]*>/g, to: "jest.Mock" },

        { from: /\bjasmine\.Spy\b/g, to: "jest.Mock" },

        // Handle generic spyOn with explicit .and.callThrough() first

        {
            from: /(?<!jest\.)spyOn<[^>]+>\s*\(\s*([^,]+)\s*,\s*(['\"][^'\"\\]+['\"])\s*\)\.and\.callThrough\(\)/g,
            to: (match, obj, method) => `jest.spyOn(${obj}, ${method} as any).mockImplementation()`,
        },

        // Handle generic spyOn with no chained and.* calls

        {
            from: /(?<!jest\.)spyOn<[^>]+>\s*\(\s*([^,]+)\s*,\s*(['\"][^'\"\\]+['\"])\s*\)/g,
            to: (match, obj, method) => `jest.spyOn(${obj}, ${method} as any)`,
        },

        // ✅ FORCE spyOn → jest.spyOn (avoid matching when already jest.spyOn to prevent "jest.jest")

        { from: /(?<!jest\.)\bspyOn\s*\(/g, to: "jest.spyOn(" },

        // Convert Jasmine spyOnProperty(...) to jest.spyOn(..., 'prop', 'get'|'set')

        {
            from: /(?<!jest\.)\bspyOnProperty\s*\(\s*([^,]+)\s*,\s*(['\"][^'\\"\\]+['\"])\s*,\s*(['\"](?:get|set)['\"])\s*\)/g,
            to: (match, obj, prop, accessor) => `jest.spyOn(${obj}, ${prop}, ${accessor})`,
        },

        { from: /jasmine\.createSpy\(\)/g, to: "jest.fn()" },
        { from: /jasmine\.createSpy\(['"][^'"]+['"]\)/g, to: "jest.fn()" },
        {
            from: /jasmine\.createSpyObj\(['"][^'"]+['"],\s*\[([^\]]+)\]\)/g,
            to: (match, methods) => {
                const list = methods
                    .split(",")
                    .map(m => m.trim().replace(/['"]/g, ""));
                return `{ ${list.map(m => `${m}: jest.fn()`).join(", ")} } as any`;
            },
        },

        { from: /jasmine\.clock\(\)\.install\(\)/g, to: "jest.useFakeTimers()" },

        { from: /jasmine\.clock\(\)\.uninstall\(\)/g, to: "jest.useRealTimers()" },

        { from: /jasmine\.clock\(\)\.tick\(/g, to: "jest.advanceTimersByTime(" },

        { from: /\.and\.returnValue\(/g, to: ".mockReturnValue(" },

        { from: /\.and\.callFake\(/g, to: ".mockImplementation(" },

        { from: /\.and\.callThrough\(\)/g, to: ".mockImplementation()" },

        { from: /\.and\.stub\(\)/g, to: ".mockImplementation(() => {})" },

        { from: /\.and\.throwError\(/g, to: ".mockImplementation(() => { throw " },

        // Convert Jasmine spy .calls API usages to explicit Jest mock access with type casts

        // e.g. spy.calls.mostRecent().args[1] -> (spy as jest.Mock).mock.calls[(spy as jest.Mock).mock.calls.length - 1][1]

        {
            from: /([A-Za-z0-9_$\.\[\]"]+)\.calls\.mostRecent\(\)\.args\[(\d+)\]/g,
            to: (match, spy, idx) => `(${spy.trim()} as jest.Mock).mock.calls[(${spy.trim()} as jest.Mock).mock.calls.length - 1][${idx}]`
        },
        {
            from: /([A-Za-z0-9_$\.\[\]"]+)\.calls\.mostRecent\(\)\.args/g,
            to: (match, spy) => `(${spy.trim()} as jest.Mock).mock.calls[(${spy.trim()} as jest.Mock).mock.calls.length - 1]`
        },
        {
            from: /([A-Za-z0-9_$\.\[\]"]+)\.calls\.reset\(\)/g,
            to: (match, spy) => `(${spy.trim()} as jest.Mock).mockClear()`
        },
        {
            from: /([A-Za-z0-9_$\.\[\]"]+)\.calls\.count\(\)/g,
            to: (match, spy) => `(${spy.trim()} as jest.Mock).mock.calls.length`
        },


        // Convert Jasmine matchers to Jest matchers

        { from: /\.toHaveBeenCalledBefore\(/g, to: ".toHaveBeenCalledBefore(" }, // Note: Requires jest-extended

        { from: /\.toBeDefined\(\)/g, to: ".toBeDefined()" },

        { from: /\.toBeUndefined\(\)/g, to: ".toBeUndefined()" },

        { from: /\.toBeNull\(\)/g, to: ".toBeNull()" },

        { from: /\.toBeTruthy\(\)/g, to: ".toBeTruthy()" },

        { from: /\.toBeFalsy\(\)/g, to: ".toBeFalsy()" },

        { from: /\.toContain\(/g, to: ".toContain(" },

        { from: /\.toBeLessThan\(/g, to: ".toBeLessThan(" },

        { from: /\.toBeGreaterThan\(/g, to: ".toBeGreaterThan(" },

        { from: /\.toBeCloseTo\(/g, to: ".toBeCloseTo(" },

        { from: /\.toThrow\(/g, to: ".toThrow(" },

        { from: /\.toThrowError\(/g, to: ".toThrow(" },

        { from: /\.toMatch\(/g, to: ".toMatch(" },

        // Convert fit/fdescribe to test.only/describe.only

        { from: /\bfit\(/g, to: "it.only(" },

        { from: /\bfdescribe\(/g, to: "describe.only(" },

        { from: /\bxit\(/g, to: "it.skip(" },

        { from: /\bxdescribe\(/g, to: "describe.skip(" },

        { from: /import.*jasmine.*/g, to: "// Jasmine import removed" },

        // Cast jest.spyOn(...) results to `any` when followed by mock calls

        {
            from: /(jest\.spyOn\([^)]*\))\.mockReturnValue(Once)?\(/g,
            to: (match, spyCall, once) => {
                if (spyCall.includes(' as any')) return `(${spyCall}).mockReturnValue${once || ""}(`;
                return `(${spyCall} as any).mockReturnValue${once || ""}(`;
            },
        },
        {
            from: /(jest\.spyOn\([^)]*\))\.mockImplementation(Once)?\(/g,
            to: (match, spyCall, once) => {
                if (spyCall.includes(' as any')) return `(${spyCall}).mockImplementation${once || ""}(`;
                return `(${spyCall} as any).mockImplementation${once || ""}(`;
            },
        },
    ];



    replacements.forEach(({ from, to }) => {
        converted = converted.replace(from, to);
    });
    return converted;
}


function migrateFile(file) {
    const content = fs.readFileSync(file, "utf8");
    const out = convertJasmineToJest(content);
    fs.writeFileSync(file, out);
}


function removeJasmineFromProject() {
    const steps = [];

    // 1) Remove devDependencies from package.json

    const pkgPath = path.join(process.cwd(), "package.json");

    if (fs.existsSync(pkgPath)) {
        const pkg = readJsonSafe(pkgPath);
        const removeDeps = ["@types/jasmine", "jasmine", "jasmine-core", "karma-jasmine"];
        if (pkg.devDependencies) {
            removeDeps.forEach(d => delete pkg.devDependencies[d]);
        }
        if (pkg.dependencies) {
            removeDeps.forEach(d => delete pkg.dependencies[d]);
        }
        fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
        steps.push("package.json updated (removed Jasmine entries)");
    }



    // 2) Remove UnitTest/test-main.ts (Jasmine test-main)

    const testMain = path.join(process.cwd(), "UnitTest", "test-main.ts");
    if (fs.existsSync(testMain)) {
        fs.unlinkSync(testMain);
        steps.push("UnitTest/test-main.ts removed");
    }



    // 3) Update gulpfile.js to remove jasmine copy task and references

    const gulpPath = path.join(process.cwd(), "gulpfile.js");
    if (fs.existsSync(gulpPath)) {
        let gulpSrc = fs.readFileSync(gulpPath, "utf8");
        // Remove the copy-jasmin-core task
        gulpSrc = gulpSrc.replace(/\n\s*gulp\.task\("copy-jasmine-core"[\s\S]*?\);\n/, "\n");
        // Remove occurrences in the copy-static-files-uibb parallel list
        gulpSrc = gulpSrc.replace(/,?\s*"copy-jasmine-core"/, "");
        fs.writeFileSync(gulpPath, gulpSrc);
        steps.push("gulpfile.js cleaned of jasmine copy task");
    }



    // 4) Remove built jasmine lib folder if present

    const builtJasmine = path.join(process.cwd(), "js", "lib", "jasmine-core");
    if (fs.existsSync(builtJasmine)) {
        try {
            fs.rmSync(builtJasmine, { recursive: true, force: true });
        } catch (e) {
            // fallback for older Node versions
            execSync(`rmdir /s /q "${builtJasmine}"`, { stdio: "ignore" });
        }
        steps.push("js/lib/jasmine-core removed");
    }

    // 5) Try to uninstall packages (best-effort)

    const uninstallResult = uninstallJasmineDeps();
    steps.push(uninstallResult);
    return steps;
}

// Tool handlers

server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
        {
            name: "setupFullJestEnvironment",
            description:
                "Install Jest, verify installation, create configs, update tsconfig and package.json",
            inputSchema: { type: "object", properties: {} },
        },
        {
            name: "migrateSingleTest",
            description: "Migrate one Jasmine test file to Jest",
            inputSchema: {
                type: "object",
                required: ["filePath"],
                properties: { filePath: { type: "string" } },
            },
        },
        {
            name: "autoMigrateProject",
            description: "Migrate all Jasmine tests in project",
            inputSchema: { type: "object", properties: {} },
        },
        {
            name: "reportAndMigrate",
            description: "Scan project and migrate all tests",
            inputSchema: { type: "object", properties: {} },
        },
        {
            name: "runFullMigrationPipeline",
            description: "Run full migration pipeline",
            inputSchema: { type: "object", properties: {} },
        },
        {
            name: "removeJasmineFromProject",
            description: "Remove Jasmine runner files, gulp tasks and devDependencies from the project",
            inputSchema: { type: "object", properties: {} },
        },
    ],

}));

// Tool handlers

server.setRequestHandler(CallToolRequestSchema, async req => {
    const { name, arguments: args } = req.params;

    switch (name) {

        case "setupFullJestEnvironment": {
            const steps = setupFullJest();
            return {
                content: [
                    {
                        type: "text",
                        text:
                            "Jest setup completed:\n" +
                            steps.map(s => "✅ " + s).join("\n"),
                    },
                ],
            };
        }

        case "migrateSingleTest": {
            ensureJestSetup();
            const file = args.filePath;
            if (!fs.existsSync(file))
                return { content: [{ type: "text", text: "File not found" }] };
            migrateFile(file);
            return {
                content: [{ type: "text", text: `Migrated ${file}` }],
            };

        }

        case "autoMigrateProject": {
            ensureJestSetup();
            const tests = findTests();
            tests.forEach(migrateFile);
            return {
                content: [{ type: "text", text: `Migrated ${tests.length} files` }],
            };
        }

        case "reportAndMigrate": {

            ensureJestSetup();
            const tests = findTests();
            tests.forEach(migrateFile);

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(
                            {
                                jestConfigured: jestConfigured(),
                                migrated: tests.length,
                            },
                            null,
                            2
                        ),
                    },
                ],
            };
        }

        case "runFullMigrationPipeline": {
            const steps = setupFullJest();
            const tests = findTests();
            steps.push(`Found ${tests.length} tests`);
            tests.forEach(migrateFile);
            steps.push(`Migrated ${tests.length} tests`);

            return {
                content: [
                    {
                        type: "text",
                        text:
                            "Full pipeline completed:\n" +
                            steps.map(s => "✅ " + s).join("\n"),
                    },
                ],
            };
        }

        case "removeJasmineFromProject": {
            const steps = removeJasmineFromProject();
            return {
                content: [
                    {
                        type: "text",
                        text: "Jasmine removal completed:\n" + steps.map(s => "✅ " + s).join("\n"),

                    },
                ],
            };
        }

        default:
            throw new Error("Unknown tool");
    }
});



await server.connect(new StdioServerTransport());
