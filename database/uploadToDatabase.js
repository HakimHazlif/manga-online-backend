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
function runSQLFiles() {
    return __awaiter(this, void 0, void 0, function () {
        var connection, filesOrder, _i, filesOrder_1, filePath, sql, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, (0, promise_1.createConnection)({
                        host: process.env.MYSQL_HOST,
                        port: Number(process.env.MYSQL_PORT) || 3306,
                        user: process.env.MYSQL_USER,
                        password: process.env.MYSQL_PASSWORD,
                        database: process.env.NODE_ENV === 'e2e'
                            ? process.env.TEST_MYSQL_DATABASE
                            : process.env.MYSQL_DATABASE,
                        multipleStatements: true
                    })
                    // id.sql, job.sql, reminders.sql, activations.sql, ad_placement.sql, failed_jobs.sql, menu_nodes.sql, menus.sql, options.sql, queues.sql
                    //  bookmarks.sql, comments.sql, bookbase/item_ratings.sql, notif_settings.sql, notifications.sql, page_cms.sql, password_reminders.sql, permission_role.sql, permissions.sql, persistences.sql, placement.sql, posts.sql, role_users.sql.sql, roles.sql, throttle.sql, assigned_roles.sql
                ];
                case 1:
                    connection = _a.sent();
                    filesOrder = [
                        'database/createsAndInserts/author.sql',
                        'database/createsAndInserts/category.sql',
                        'database/createsAndInserts/status.sql',
                        'database/createsAndInserts/comictype.sql',
                        'database/createsAndInserts/users.sql',
                        'database/createsAndInserts/roles.sql',
                        'database/createsAndInserts/permissions.sql',
                        'database/createsAndInserts/permission_role.sql',
                        'database/createsAndInserts/manga.sql',
                        'database/createsAndInserts/posts.sql',
                        'database/createsAndInserts/author_manga.sql',
                        'database/createsAndInserts/category_manga.sql',
                        'database/createsAndInserts/chapter.sql',
                        'database/createsAndInserts/page.sql',
                        'database/createsAndInserts/ratings.sql',
                        'database/createsAndInserts/bookmarks.sql',
                        'database/createsAndInserts/favorites.sql',
                        'database/createsAndInserts/comment.sql',
                        'database/createsAndInserts/reply.sql',
                        'database/createsAndInserts/reaction.sql'
                    ];
                    _a.label = 2;
                case 2:
                    _a.trys.push([2, 12, 14, 16]);
                    return [4 /*yield*/, connection.beginTransaction()];
                case 3:
                    _a.sent();
                    console.log('🔧 Disabling foreign key checks...');
                    return [4 /*yield*/, connection.query('SET FOREIGN_KEY_CHECKS = 0')];
                case 4:
                    _a.sent();
                    _i = 0, filesOrder_1 = filesOrder;
                    _a.label = 5;
                case 5:
                    if (!(_i < filesOrder_1.length)) return [3 /*break*/, 9];
                    filePath = filesOrder_1[_i];
                    console.log("\uD83D\uDE80 Executing: ".concat(filePath));
                    return [4 /*yield*/, fs.readFile(filePath, 'utf8')];
                case 6:
                    sql = _a.sent();
                    return [4 /*yield*/, connection.query(sql)];
                case 7:
                    _a.sent();
                    console.log("\u2705 Success: ".concat(filePath));
                    _a.label = 8;
                case 8:
                    _i++;
                    return [3 /*break*/, 5];
                case 9: 
                // // تنفيذ ملفات الـ triggers
                // for (const triggerFile of triggers) {
                //   console.log(`⚙️ Executing trigger: ${triggerFile}`)
                //   const sql = await fs.readFile(triggerFile, 'utf8')
                //   await connection.query(sql)
                //   console.log(`✅ Trigger created: ${triggerFile}`)
                // }
                return [4 /*yield*/, connection.query('SET FOREIGN_KEY_CHECKS = 1')];
                case 10:
                    // // تنفيذ ملفات الـ triggers
                    // for (const triggerFile of triggers) {
                    //   console.log(`⚙️ Executing trigger: ${triggerFile}`)
                    //   const sql = await fs.readFile(triggerFile, 'utf8')
                    //   await connection.query(sql)
                    //   console.log(`✅ Trigger created: ${triggerFile}`)
                    // }
                    _a.sent();
                    console.log('🔧 Enabling foreign key checks...');
                    return [4 /*yield*/, connection.commit()];
                case 11:
                    _a.sent();
                    console.log('✅ Transaction committed');
                    return [3 /*break*/, 16];
                case 12:
                    error_1 = _a.sent();
                    return [4 /*yield*/, connection.rollback()];
                case 13:
                    _a.sent();
                    console.error('❌ Transaction rolled back due to error:', error_1);
                    return [3 /*break*/, 16];
                case 14: return [4 /*yield*/, connection.end()];
                case 15:
                    _a.sent();
                    console.log('🛑 MySQL connection closed.');
                    return [7 /*endfinally*/];
                case 16: return [2 /*return*/];
            }
        });
    });
}
runSQLFiles().catch(console.error);
