// Registers the Swift PushHelper module (PushHelper.swift) with React Native.
#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(PushHelper, NSObject)

RCT_EXTERN_METHOD(setBadgeCount:(nonnull NSNumber *)count)
RCT_EXTERN_METHOD(clearDelivered:(NSArray<NSString *> *)ids)
RCT_EXTERN_METHOD(clearAllDelivered)

@end
