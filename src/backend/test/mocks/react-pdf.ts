export const Document = 'Document';
export const Page = 'Page';
export const Text = 'Text';
export const View = 'View';
export const StyleSheet = { create: <T>(styles: T) => styles };
export const renderToBuffer = async () => Buffer.from('%PDF-1.4 mock invoice');
