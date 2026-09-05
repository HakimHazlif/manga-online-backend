"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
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
exports.mapsRegistry = void 0;
var promise_1 = require("mysql2/promise");
require("dotenv/config");
var prisma_1 = require("../prisma");
var migrateAuthor_1 = require("./migrateAuthor");
var migrateManga_1 = require("./migrateManga");
var migrateAuthorManga_1 = require("./migrateAuthorManga");
var migrateStatus_1 = require("./migrateStatus");
var migrateComicType_1 = require("./migrateComicType");
var migrateUsers_1 = require("./migrateUsers");
var migrateRoles_1 = require("./migrateRoles");
var migratePermissions_1 = require("./migratePermissions");
var migratePermissionRoles_1 = require("./migratePermissionRoles");
var migrateBookmarks_1 = require("./migrateBookmarks");
var migrateChapter_1 = require("./migrateChapter");
var migratePages_1 = require("./migratePages");
var migrateCategoryManga_1 = require("./migrateCategoryManga");
var migrateCategories_1 = require("./migrateCategories");
var migrateRatings_1 = require("./migrateRatings");
var migratePosts_1 = require("./migratePosts");
function initializeDB() {
    return __awaiter(this, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, (0, promise_1.createConnection)({
                        host: process.env.MYSQL_HOST,
                        port: Number(process.env.MYSQL_PORT) || 3306,
                        user: process.env.MYSQL_USER,
                        password: process.env.MYSQL_PASSWORD,
                        database: process.env.MYSQL_DATABASE,
                        multipleStatements: true
                    })];
                case 1: return [2 /*return*/, _a.sent()];
            }
        });
    });
}
exports.mapsRegistry = [
    'userMap',
    'authorMap',
    'mangaMap',
    'chapterMap',
    'categoryMap',
    'comicTypeMap',
    'statusMap',
    'permissionMap',
    'roleMap'
].reduce(function (maps, key) {
    var _a;
    return (__assign(__assign({}, maps), (_a = {}, _a[key] = new Map(), _a)));
}, {});
function migrate() {
    return __awaiter(this, void 0, void 0, function () {
        var userMap, authorMap, mangaMap, chapterMap, categoryMap, comicTypeMap, statusMap, permissionMap, roleMap, mysqlDB, args, err_1, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 24, , 25]);
                    userMap = exports.mapsRegistry.userMap, authorMap = exports.mapsRegistry.authorMap, mangaMap = exports.mapsRegistry.mangaMap, chapterMap = exports.mapsRegistry.chapterMap, categoryMap = exports.mapsRegistry.categoryMap, comicTypeMap = exports.mapsRegistry.comicTypeMap, statusMap = exports.mapsRegistry.statusMap, permissionMap = exports.mapsRegistry.permissionMap, roleMap = exports.mapsRegistry.roleMap;
                    return [4 /*yield*/, initializeDB()];
                case 1:
                    mysqlDB = _a.sent();
                    args = { mysql: mysqlDB, prisma: prisma_1.prisma };
                    _a.label = 2;
                case 2:
                    _a.trys.push([2, 19, 20, 23]);
                    return [4 /*yield*/, (0, migrateAuthor_1.migrateAuthors)(__assign(__assign({}, args), { authorMap: authorMap }))];
                case 3:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateStatus_1.migrateStatus)(__assign(__assign({}, args), { statusMap: statusMap }))];
                case 4:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateComicType_1.migrateComicTypes)(__assign(__assign({}, args), { comicTypeMap: comicTypeMap }))];
                case 5:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateCategories_1.migrateCategories)(__assign(__assign({}, args), { categoryMap: categoryMap }))];
                case 6:
                    _a.sent();
                    return [4 /*yield*/, (0, migratePermissions_1.migratePermissions)(__assign(__assign({}, args), { permissionMap: permissionMap }))];
                case 7:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateRoles_1.migrateRoles)(__assign(__assign({}, args), { roleMap: roleMap }))];
                case 8:
                    _a.sent();
                    return [4 /*yield*/, (0, migratePermissionRoles_1.migratePermissionRoles)(__assign(__assign({}, args), { foreignKeys: { roleMap: roleMap, permissionMap: permissionMap } }))];
                case 9:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateUsers_1.migrateUsers)(__assign(__assign({}, args), { userMap: userMap, foreignKeys: { roleMap: roleMap } }))];
                case 10:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateManga_1.migrateMangas)(__assign(__assign({}, args), { mangaMap: mangaMap, foreignKeys: { statusMap: statusMap, comicTypeMap: comicTypeMap, userMap: userMap } }))];
                case 11:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateAuthorManga_1.migrateAuthorMangas)(__assign(__assign({}, args), { foreignKeys: { mangaMap: mangaMap, authorMap: authorMap } }))];
                case 12:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateCategoryManga_1.migrateCategoryMangas)(__assign(__assign({}, args), { foreignKeys: { mangaMap: mangaMap, categoryMap: categoryMap } }))];
                case 13:
                    _a.sent();
                    return [4 /*yield*/, (0, migratePosts_1.migratePosts)(__assign(__assign({}, args), { foreignKeys: { userMap: userMap, mangaMap: mangaMap } }))];
                case 14:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateChapter_1.migrateChapters)(__assign(__assign({}, args), { chapterMap: chapterMap, foreignKeys: { mangaMap: mangaMap, userMap: userMap } }))];
                case 15:
                    _a.sent();
                    return [4 /*yield*/, (0, migratePages_1.migratePages)(__assign(__assign({}, args), { foreignKeys: { chapterMap: chapterMap } }))];
                case 16:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateRatings_1.migrateRatings)(__assign(__assign({}, args), { foreignKeys: { userMap: userMap, mangaMap: mangaMap } }))];
                case 17:
                    _a.sent();
                    return [4 /*yield*/, (0, migrateBookmarks_1.migrateBookmarks)(__assign(__assign({}, args), { foreignKeys: { mangaMap: mangaMap, userMap: userMap, chapterMap: chapterMap } }))];
                case 18:
                    _a.sent();
                    console.log('Migration completed');
                    return [3 /*break*/, 23];
                case 19:
                    err_1 = _a.sent();
                    throw new Error(err_1);
                case 20: return [4 /*yield*/, prisma_1.prisma.$disconnect()];
                case 21:
                    _a.sent();
                    return [4 /*yield*/, mysqlDB.end()];
                case 22:
                    _a.sent();
                    return [7 /*endfinally*/];
                case 23: return [3 /*break*/, 25];
                case 24:
                    error_1 = _a.sent();
                    console.log(error_1);
                    return [3 /*break*/, 25];
                case 25: return [2 /*return*/];
            }
        });
    });
}
migrate();
