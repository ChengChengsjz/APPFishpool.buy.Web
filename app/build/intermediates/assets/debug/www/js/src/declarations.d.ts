// Global type declarations for external libraries

declare const CryptoJS: {
    enc: {
        Base64: {
            parse(str: string): any;
            stringify(wordArray: any): string;
        };
    };
    HmacSHA256(message: string, key: any): any;
};

declare const mqtt: {
    connect(url: string, options?: any): any;
};

declare const Chart: any;
