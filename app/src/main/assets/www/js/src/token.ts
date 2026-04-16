namespace SmartHome.Token {
    export function generateToken(
        productId: string,
        deviceName: string,
        deviceKey: string,
        expirySeconds: number = 31536000
    ): string {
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

    export interface TokenConnectParams {
        clientId: string;
        username: string;
        password: string;
    }

    export function buildConnectParams(
        productId: string,
        deviceName: string,
        deviceKey: string
    ): TokenConnectParams {
        return {
            clientId: deviceName,
            username: productId,
            password: generateToken(productId, deviceName, deviceKey)
        };
    }
}
