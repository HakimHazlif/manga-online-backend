"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
var fs = require("fs/promises");
var promise_1 = require("mysql2/promise");
require("dotenv/config");
// Run with --clean to drop every table of the database before seeding:
//   npm run seed:mysql -- --clean
var CLEAN = process.argv.includes('--clean');
var filesOrder = [
    'author.sql',
    'category.sql',
    'status.sql',
    'comictype.sql',
    'roles.sql',
    'permissions.sql',
    'permission_role.sql',
    'users.sql',
    'manga.sql',
    'posts.sql',
    'author_manga.sql',
    'category_manga.sql',
    'chapter.sql',
    'page.sql',
    'ratings.sql',
    'bookmarks.sql',
    'favorites.sql',
    'comment.sql',
    'reaction.sql'
].map(function (r) { return "database/createsAndInserts/".concat(r); });
function dropAllTables(connection, database) {
    return __awaiter(this, void 0, void 0, function () {
        var tables, _i, tables_1, name_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, connection.query("SELECT table_name AS name\n     FROM information_schema.tables\n     WHERE table_schema = ? AND table_type = 'BASE TABLE'", [database])];
                case 1:
                    tables = (_a.sent())[0];
                    _i = 0, tables_1 = tables;
                    _a.label = 2;
                case 2:
                    if (!(_i < tables_1.length)) return [3 /*break*/, 5];
                    name_1 = tables_1[_i].name;
                    return [4 /*yield*/, connection.query("DROP TABLE IF EXISTS `".concat(name_1, "`"))];
                case 3:
                    _a.sent();
                    _a.label = 4;
                case 4:
                    _i++;
                    return [3 /*break*/, 2];
                case 5: return [2 /*return*/];
            }
        });
    });
}
function runSQLFiles() {
    return __awaiter(this, void 0, void 0, function () {
        var database, connection, _i, filesOrder_1, filePath, sql, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    database = process.env.MYSQL_DATABASE;
                    if (!database)
                        throw new Error('MYSQL_DATABASE is not set');
                    return [4 /*yield*/, (0, promise_1.createConnection)({
                            host: process.env.MYSQL_HOST,
                            port: Number(process.env.MYSQL_PORT) || 3306,
                            user: process.env.MYSQL_USER,
                            password: process.env.MYSQL_PASSWORD,
                            database: database,
                            multipleStatements: true
                        })
                        // NOTE: no transaction on purpose. The SQL files contain DDL statements
                        // (CREATE TABLE, ...), which MySQL commits implicitly, so a transaction
                        // could not undo them anyway. If a run fails, use --clean to start over.
                    ];
                case 1:
                    connection = _a.sent();
                    _a.label = 2;
                case 2:
                    _a.trys.push([2, 11, 12, 15]);
                    console.log('🔧 Disabling foreign key checks...');
                    return [4 /*yield*/, connection.query('SET FOREIGN_KEY_CHECKS = 0')];
                case 3:
                    _a.sent();
                    if (!CLEAN) return [3 /*break*/, 5];
                    console.log("\uD83E\uDDF9 Dropping every table in \"".concat(database, "\"..."));
                    return [4 /*yield*/, dropAllTables(connection, database)];
                case 4:
                    _a.sent();
                    _a.label = 5;
                case 5:
                    _i = 0, filesOrder_1 = filesOrder;
                    _a.label = 6;
                case 6:
                    if (!(_i < filesOrder_1.length)) return [3 /*break*/, 10];
                    filePath = filesOrder_1[_i];
                    console.log("\uD83D\uDE80 Executing: ".concat(filePath));
                    return [4 /*yield*/, fs.readFile(filePath, 'utf8')];
                case 7:
                    sql = _a.sent();
                    return [4 /*yield*/, connection.query(sql)];
                case 8:
                    _a.sent();
                    console.log("\u2705 Success: ".concat(filePath));
                    _a.label = 9;
                case 9:
                    _i++;
                    return [3 /*break*/, 6];
                case 10:
                    console.log('✅ All files executed');
                    return [3 /*break*/, 15];
                case 11:
                    error_1 = _a.sent();
                    console.error("\u274C Seeding failed. \"".concat(database, "\" may be partially populated: run again with --clean to start from an empty database."));
                    console.error(error_1);
                    process.exitCode = 1;
                    return [3 /*break*/, 15];
                case 12:
                    console.log('🔧 Enabling foreign key checks...');
                    return [4 /*yield*/, connection.query('SET FOREIGN_KEY_CHECKS = 1').catch(function () { return undefined; })];
                case 13:
                    _a.sent();
                    return [4 /*yield*/, connection.end()];
                case 14:
                    _a.sent();
                    console.log('🛑 MySQL connection closed.');
                    return [7 /*endfinally*/];
                case 15: return [2 /*return*/];
            }
        });
    });
}
runSQLFiles().catch(function (error) {
    console.error(error);
    process.exitCode = 1;
});
