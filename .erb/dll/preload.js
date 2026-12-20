(function webpackUniversalModuleDefinition(root, factory) {
	if(typeof exports === 'object' && typeof module === 'object')
		module.exports = factory();
	else if(typeof define === 'function' && define.amd)
		define([], factory);
	else {
		var a = factory();
		for(var i in a) (typeof exports === 'object' ? exports : root)[i] = a[i];
	}
})(global, () => {
return /******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ "electron"
/*!***************************!*\
  !*** external "electron" ***!
  \***************************/
(module) {

module.exports = require("electron");

/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	const __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		const cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		const module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		if (!(moduleId in __webpack_modules__)) {
/******/ 			delete __webpack_module_cache__[moduleId];
/******/ 			const e = new Error("Cannot find module '" + moduleId + "'");
/******/ 			e.code = 'MODULE_NOT_FOUND';
/******/ 			throw e;
/******/ 		}
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	// define __esModule on exports
/******/ 	__webpack_require__.r = (exports) => {
/******/ 		Object.defineProperties(exports, { [Symbol.toStringTag]: { value: 'Module' }, __esModule: { value: true } });
/******/ 	};
/******/ 	
/************************************************************************/
let __webpack_exports__ = {};
// This entry needs to be wrapped in an IIFE because it needs to be isolated against other modules in the chunk.
(() => {
/*!*****************************!*\
  !*** ./src/main/preload.ts ***!
  \*****************************/
__webpack_require__.r(__webpack_exports__);
/* harmony import */ var electron__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! electron */ "electron");
// Disable no-unused-vars, broken for spread args
/* eslint no-unused-vars: off */

const electronHandler = {
    ipcRenderer: {
        sendMessage(channel, ...args) {
            electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.send(channel, ...args);
        },
        get(channel) {
            return electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.sendSync(channel);
        },
        on(channel, func) {
            const subscription = (_event, ...args) => func(...args);
            electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.on(channel, subscription);
            return () => {
                electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.removeListener(channel, subscription);
            };
        },
        // 这个once方法是特别的，因为它确保了事件处理函数只会被调用一次，然后自动移除。
        once(channel, func) {
            electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.once(channel, (_event, ...args) => func(...args));
        },
        remove(channel) {
            electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.removeAllListeners(channel);
        },
        removeListener(channel, func) {
            electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.removeListener(channel, func);
        },
        invoke(channel, ...args) {
            return electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.invoke(channel, ...args);
        },
    },
    store: {
        get(key) {
            return electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.sendSync('electron-store-get', key);
        },
        set(key, value) {
            electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.send('electron-store-set', key, value);
        },
        remove(key) {
            electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.send('electron-store-remove', key);
        },
    },
    auth: {
        login() {
            electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.send('open-url', 'https://chat.lazaytools.top/login/logincallback?redirectUri=lazytools://logincallback');
        },
    },
    getEnv: (key) => {
        const v = electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.sendSync('get-env', key);
        return v;
    },
    getPort: () => {
        const v = electron__WEBPACK_IMPORTED_MODULE_0__.ipcRenderer.sendSync('get-port');
        return v;
    },
    getArgs: () => process.argv,
};
// 把功能暴露给渲染进程
electron__WEBPACK_IMPORTED_MODULE_0__.contextBridge.exposeInMainWorld('electron', electronHandler);

})();

/******/ 	return __webpack_exports__;
/******/ })()
;
});
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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QUMsQ0FBQztRQUMvQyxPQUFPLENBQUMsQ0FBQztJQUNYLENBQUM7SUFDRCxPQUFPLEVBQUUsR0FBRyxFQUFFO1FBQ1osTUFBTSxDQUFDLEdBQUcsaURBQVcsQ0FBQyxRQUFRLENBQUMsVUFBVSxDQUFDLENBQUM7UUFDM0MsT0FBTyxDQUFDLENBQUM7SUFDWCxDQUFDO0lBQ0QsT0FBTyxFQUFFLEdBQUcsRUFBRSxDQUFDLE9BQU8sQ0FBQyxJQUFJO0NBQzVCLENBQUM7QUFJRixhQUFhO0FBQ2IsbURBQWEsQ0FBQyxpQkFBaUIsQ0FBQyxVQUFVLEVBQUUsZUFBZSxDQUFDLENBQUMiLCJzb3VyY2VzIjpbIndlYnBhY2s6Ly94aW5nZS1jcy93ZWJwYWNrL3VuaXZlcnNhbE1vZHVsZURlZmluaXRpb24iLCJ3ZWJwYWNrOi8veGluZ2UtY3MvZXh0ZXJuYWwgbm9kZS1jb21tb25qcyBcImVsZWN0cm9uXCIiLCJ3ZWJwYWNrOi8veGluZ2UtY3Mvd2VicGFjay9ib290c3RyYXAiLCJ3ZWJwYWNrOi8veGluZ2UtY3Mvd2VicGFjay9ydW50aW1lL21ha2UgbmFtZXNwYWNlIG9iamVjdCIsIndlYnBhY2s6Ly94aW5nZS1jcy8uL3NyYy9tYWluL3ByZWxvYWQudHMiXSwic291cmNlc0NvbnRlbnQiOlsiKGZ1bmN0aW9uIHdlYnBhY2tVbml2ZXJzYWxNb2R1bGVEZWZpbml0aW9uKHJvb3QsIGZhY3RvcnkpIHtcblx0aWYodHlwZW9mIGV4cG9ydHMgPT09ICdvYmplY3QnICYmIHR5cGVvZiBtb2R1bGUgPT09ICdvYmplY3QnKVxuXHRcdG1vZHVsZS5leHBvcnRzID0gZmFjdG9yeSgpO1xuXHRlbHNlIGlmKHR5cGVvZiBkZWZpbmUgPT09ICdmdW5jdGlvbicgJiYgZGVmaW5lLmFtZClcblx0XHRkZWZpbmUoW10sIGZhY3RvcnkpO1xuXHRlbHNlIHtcblx0XHR2YXIgYSA9IGZhY3RvcnkoKTtcblx0XHRmb3IodmFyIGkgaW4gYSkgKHR5cGVvZiBleHBvcnRzID09PSAnb2JqZWN0JyA/IGV4cG9ydHMgOiByb290KVtpXSA9IGFbaV07XG5cdH1cbn0pKGdsb2JhbCwgKCkgPT4ge1xucmV0dXJuICIsIm1vZHVsZS5leHBvcnRzID0gcmVxdWlyZShcImVsZWN0cm9uXCIpOyIsIi8vIFRoZSBtb2R1bGUgY2FjaGVcbmNvbnN0IF9fd2VicGFja19tb2R1bGVfY2FjaGVfXyA9IHt9O1xuXG4vLyBUaGUgcmVxdWlyZSBmdW5jdGlvblxuZnVuY3Rpb24gX193ZWJwYWNrX3JlcXVpcmVfXyhtb2R1bGVJZCkge1xuXHQvLyBDaGVjayBpZiBtb2R1bGUgaXMgaW4gY2FjaGVcblx0Y29uc3QgY2FjaGVkTW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXTtcblx0aWYgKGNhY2hlZE1vZHVsZSAhPT0gdW5kZWZpbmVkKSB7XG5cdFx0cmV0dXJuIGNhY2hlZE1vZHVsZS5leHBvcnRzO1xuXHR9XG5cdC8vIENyZWF0ZSBhIG5ldyBtb2R1bGUgKGFuZCBwdXQgaXQgaW50byB0aGUgY2FjaGUpXG5cdGNvbnN0IG1vZHVsZSA9IF9fd2VicGFja19tb2R1bGVfY2FjaGVfX1ttb2R1bGVJZF0gPSB7XG5cdFx0Ly8gbm8gbW9kdWxlLmlkIG5lZWRlZFxuXHRcdC8vIG5vIG1vZHVsZS5sb2FkZWQgbmVlZGVkXG5cdFx0ZXhwb3J0czoge31cblx0fTtcblxuXHQvLyBFeGVjdXRlIHRoZSBtb2R1bGUgZnVuY3Rpb25cblx0aWYgKCEobW9kdWxlSWQgaW4gX193ZWJwYWNrX21vZHVsZXNfXykpIHtcblx0XHRkZWxldGUgX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXTtcblx0XHRjb25zdCBlID0gbmV3IEVycm9yKFwiQ2Fubm90IGZpbmQgbW9kdWxlICdcIiArIG1vZHVsZUlkICsgXCInXCIpO1xuXHRcdGUuY29kZSA9ICdNT0RVTEVfTk9UX0ZPVU5EJztcblx0XHR0aHJvdyBlO1xuXHR9XG5cdF9fd2VicGFja19tb2R1bGVzX19bbW9kdWxlSWRdKG1vZHVsZSwgbW9kdWxlLmV4cG9ydHMsIF9fd2VicGFja19yZXF1aXJlX18pO1xuXG5cdC8vIFJldHVybiB0aGUgZXhwb3J0cyBvZiB0aGUgbW9kdWxlXG5cdHJldHVybiBtb2R1bGUuZXhwb3J0cztcbn1cblxuIiwiLy8gZGVmaW5lIF9fZXNNb2R1bGUgb24gZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5yID0gKGV4cG9ydHMpID0+IHtcblx0T2JqZWN0LmRlZmluZVByb3BlcnRpZXMoZXhwb3J0cywgeyBbU3ltYm9sLnRvU3RyaW5nVGFnXTogeyB2YWx1ZTogJ01vZHVsZScgfSwgX19lc01vZHVsZTogeyB2YWx1ZTogdHJ1ZSB9IH0pO1xufTsiLCIvLyBEaXNhYmxlIG5vLXVudXNlZC12YXJzLCBicm9rZW4gZm9yIHNwcmVhZCBhcmdzXG4vKiBlc2xpbnQgbm8tdW51c2VkLXZhcnM6IG9mZiAqL1xuaW1wb3J0IHsgY29udGV4dEJyaWRnZSwgaXBjUmVuZGVyZXIsIElwY1JlbmRlcmVyRXZlbnQgfSBmcm9tICdlbGVjdHJvbic7XG5cbmV4cG9ydCB0eXBlIENoYW5uZWxzID1cbiAgfCAnaXBjLWV4YW1wbGUnXG4gIHwgJ2dldC1lbnYnXG4gIHwgJ2dldC1wb3J0J1xuICB8ICdjaGVjay1oZWFsdGgnXG4gIHwgJ2VsZWN0cm9uLXN0b3JlLWdldCdcbiAgfCAnZWxlY3Ryb24tc3RvcmUtc2V0J1xuICB8ICdlbGVjdHJvbi1zdG9yZS1yZW1vdmUnXG4gIHwgJ3JlZnJlc2gtY29uZmlnJ1xuICB8ICdvcGVuLWRpcmVjdG9yeSdcbiAgfCAnb3Blbi1sb2dnZXItZm9sZGVyJ1xuICB8ICdzZWxlY3QtZmlsZSdcbiAgfCAnc2VsZWN0ZWQtZmlsZSdcbiAgfCAnc2VsZWN0LWltYWdlJ1xuICB8ICdzZWxlY3RlZC1pbWFnZSdcbiAgfCAnc2VsZWN0LWV4ZSdcbiAgfCAnc2VsZWN0ZWQtZXhlJ1xuICB8ICdzZWxlY3QtZGlyZWN0b3J5J1xuICB8ICdzZWxlY3RlZC1kaXJlY3RvcnknXG4gIHwgJ29wZW4tdXJsJ1xuICB8ICdub3RpZmljYXRpb24nXG4gIHwgJ2dldC1icm93c2VyLXZlcnNpb24nXG4gIHwgJ2Jyb2FkY2FzdCdcbiAgfCAnb3Blbi1zZXR0aW5ncy13aW5kb3cnXG4gIHwgJ29wZW4tbGlzdGVuLXdpbmRvdydcbiAgfCAnY2xvc2UtbGlzdGVuLXdpbmRvdydcbiAgfCAndXBkYXRlLXNldHRpbmdzLXBhcmFtcydcbiAgfCAnZ2V0LXZlcnNpb24nXG4gIHwgJ2dldC1sb2dpbi1zdGF0ZSdcbiAgfCAnZ2V0LWFzc2V0cy1wYXRoJ1xuICB8ICdsb2cnXG4gIHwgJ3VwZGF0ZS1sb2dpbi1zdGF0ZSdcbiAgfCAna2JfZ2V0QWxsJ1xuICB8ICdrYl9zYXZlRmFjdCdcbiAgfCAna2JfZGVsZXRlRmFjdCdcbiAgfCAna2Jfc2F2ZUZhcSdcbiAgfCAna2JfaW1wb3J0RmFxJ1xuICB8ICdrYl9kZWxldGVGYXEnXG4gIHwgJ2tiX3NhdmVEb2MnXG4gIHwgJ2tiX2dldExvZ3MnXG4gIHwgJ2tiX3NlbGZ0ZXN0JztcblxuY29uc3QgZWxlY3Ryb25IYW5kbGVyID0ge1xuICBpcGNSZW5kZXJlcjoge1xuICAgIHNlbmRNZXNzYWdlKGNoYW5uZWw6IENoYW5uZWxzLCAuLi5hcmdzOiB1bmtub3duW10pIHtcbiAgICAgIGlwY1JlbmRlcmVyLnNlbmQoY2hhbm5lbCwgLi4uYXJncyk7XG4gICAgfSxcbiAgICBnZXQoY2hhbm5lbDogQ2hhbm5lbHMpIHtcbiAgICAgIHJldHVybiBpcGNSZW5kZXJlci5zZW5kU3luYyhjaGFubmVsKTtcbiAgICB9LFxuICAgIG9uKGNoYW5uZWw6IENoYW5uZWxzLCBmdW5jOiAoLi4uYXJnczogdW5rbm93bltdKSA9PiB2b2lkKSB7XG4gICAgICBjb25zdCBzdWJzY3JpcHRpb24gPSAoX2V2ZW50OiBJcGNSZW5kZXJlckV2ZW50LCAuLi5hcmdzOiB1bmtub3duW10pID0+XG4gICAgICAgIGZ1bmMoLi4uYXJncyk7XG4gICAgICBpcGNSZW5kZXJlci5vbihjaGFubmVsLCBzdWJzY3JpcHRpb24pO1xuXG4gICAgICByZXR1cm4gKCkgPT4ge1xuICAgICAgICBpcGNSZW5kZXJlci5yZW1vdmVMaXN0ZW5lcihjaGFubmVsLCBzdWJzY3JpcHRpb24pO1xuICAgICAgfTtcbiAgICB9LFxuICAgIC8vIOi/meS4qm9uY2Xmlrnms5XmmK/nibnliKvnmoTvvIzlm6DkuLrlroPnoa7kv53kuobkuovku7blpITnkIblh73mlbDlj6rkvJrooqvosIPnlKjkuIDmrKHvvIznhLblkI7oh6rliqjnp7vpmaTjgIJcbiAgICBvbmNlKGNoYW5uZWw6IENoYW5uZWxzLCBmdW5jOiAoLi4uYXJnczogdW5rbm93bltdKSA9PiB2b2lkKSB7XG4gICAgICBpcGNSZW5kZXJlci5vbmNlKGNoYW5uZWwsIChfZXZlbnQsIC4uLmFyZ3MpID0+IGZ1bmMoLi4uYXJncykpO1xuICAgIH0sXG4gICAgcmVtb3ZlKGNoYW5uZWw6IENoYW5uZWxzKSB7XG4gICAgICBpcGNSZW5kZXJlci5yZW1vdmVBbGxMaXN0ZW5lcnMoY2hhbm5lbCk7XG4gICAgfSxcbiAgICByZW1vdmVMaXN0ZW5lcihjaGFubmVsOiBDaGFubmVscywgZnVuYzogKC4uLmFyZ3M6IHVua25vd25bXSkgPT4gdm9pZCkge1xuICAgICAgaXBjUmVuZGVyZXIucmVtb3ZlTGlzdGVuZXIoY2hhbm5lbCwgZnVuYyk7XG4gICAgfSxcbiAgICBpbnZva2UoY2hhbm5lbDogQ2hhbm5lbHMsIC4uLmFyZ3M6IHVua25vd25bXSkge1xuICAgICAgcmV0dXJuIGlwY1JlbmRlcmVyLmludm9rZShjaGFubmVsLCAuLi5hcmdzKTtcbiAgICB9LFxuICB9LFxuICBzdG9yZToge1xuICAgIGdldChrZXk6IHN0cmluZykge1xuICAgICAgcmV0dXJuIGlwY1JlbmRlcmVyLnNlbmRTeW5jKCdlbGVjdHJvbi1zdG9yZS1nZXQnLCBrZXkpO1xuICAgIH0sXG4gICAgc2V0KGtleTogc3RyaW5nLCB2YWx1ZTogc3RyaW5nKSB7XG4gICAgICBpcGNSZW5kZXJlci5zZW5kKCdlbGVjdHJvbi1zdG9yZS1zZXQnLCBrZXksIHZhbHVlKTtcbiAgICB9LFxuICAgIHJlbW92ZShrZXk6IHN0cmluZykge1xuICAgICAgaXBjUmVuZGVyZXIuc2VuZCgnZWxlY3Ryb24tc3RvcmUtcmVtb3ZlJywga2V5KTtcbiAgICB9LFxuICB9LFxuICBhdXRoOiB7XG4gICAgbG9naW4oKSB7XG4gICAgICBpcGNSZW5kZXJlci5zZW5kKFxuICAgICAgICAnb3Blbi11cmwnLFxuICAgICAgICAnaHR0cHM6Ly9jaGF0LmxhemF5dG9vbHMudG9wL2xvZ2luL2xvZ2luY2FsbGJhY2s/cmVkaXJlY3RVcmk9bGF6eXRvb2xzOi8vbG9naW5jYWxsYmFjaycsXG4gICAgICApO1xuICAgIH0sXG4gIH0sXG4gIGdldEVudjogKGtleTogc3RyaW5nKSA9PiB7XG4gICAgY29uc3QgdiA9IGlwY1JlbmRlcmVyLnNlbmRTeW5jKCdnZXQtZW52Jywga2V5KTtcbiAgICByZXR1cm4gdjtcbiAgfSxcbiAgZ2V0UG9ydDogKCkgPT4ge1xuICAgIGNvbnN0IHYgPSBpcGNSZW5kZXJlci5zZW5kU3luYygnZ2V0LXBvcnQnKTtcbiAgICByZXR1cm4gdjtcbiAgfSxcbiAgZ2V0QXJnczogKCkgPT4gcHJvY2Vzcy5hcmd2LFxufTtcblxuZXhwb3J0IHR5cGUgRWxlY3Ryb25IYW5kbGVyID0gdHlwZW9mIGVsZWN0cm9uSGFuZGxlcjtcblxuLy8g5oqK5Yqf6IO95pq06Zyy57uZ5riy5p+T6L+b56iLXG5jb250ZXh0QnJpZGdlLmV4cG9zZUluTWFpbldvcmxkKCdlbGVjdHJvbicsIGVsZWN0cm9uSGFuZGxlcik7XG4iXSwibmFtZXMiOltdLCJzb3VyY2VSb290IjoiIn0=