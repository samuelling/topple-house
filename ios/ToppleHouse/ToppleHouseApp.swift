import SwiftUI

@main
struct ToppleHouseApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color("Room").ignoresSafeArea())
                .statusBarHidden()
                .persistentSystemOverlays(.hidden)      // the home bar fades while you play
                .defersSystemGestures(on: .all)         // a line drawn to the edge isn't a swipe home
        }
    }
}
