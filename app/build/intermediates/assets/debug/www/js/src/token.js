"use strict";
var SmartHome;
(function (SmartHome) {
    var Token;
    (function (Token) {
        function generateToken(productId, deviceName, deviceKey, expirySeconds = 31536000) {
            const version = '2018-10-31';
            const method = 'hmacsha256';
            const res = `products/${productId}/devices/${deviceName}`;
            const et = String(Math.floor(Date.now() / 1000) + expirySeconds);
            const signString = `${et}\n${method}\n${res}\n${version}`;
            const key = CryptoJS.enc.Base64.parse(deviceKey);
            const hmac = CryptoJS.HmacSHA256(signString, key);
            const sign = encodeURIComponent(CryptoJS.enc.Base64.stringify(hmac));
            const encodedRes = encodeURIComponent(res);
            return `version=${version}&res=${encodedRes}&et=${et}&method=${method}&sign=${sign}`;
        }
        Token.generateToken = generateToken;
        function buildConnectParams(productId, deviceName, deviceKey) {
            return {
                clientId: deviceName,
                username: productId,
                password: generateToken(productId, deviceName, deviceKey)
            };
        }
        Token.buildConnectParams = buildConnectParams;
    })(Token = SmartHome.Token || (SmartHome.Token = {}));
})(SmartHome || (SmartHome = {}));
//# sourceMappingURL=token.js.map