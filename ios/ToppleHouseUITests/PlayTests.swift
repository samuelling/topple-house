import XCTest

/// Plays the playroom with real touches: lay a line up from the marble, topple it, turn the phone, leave and come back.
final class PlayTests: XCTestCase {
    private func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name; a.lifetime = .keepAlways; add(a)
    }

    private func has90(_ app: XCUIApplication) -> Bool {
        app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH '90'")).firstMatch.exists
    }

    func testPlay() throws {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchArguments = ["-fresh"]
        app.launch()
        let web = app.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout: 60))
        sleep(8); shot("1-menu")
        app.terminate()

        app.launchArguments = ["-fresh", "-room", "playroom"]
        app.launch()
        let topple = app.buttons["Topple"].firstMatch
        XCTAssertTrue(topple.waitForExistence(timeout: 60))
        sleep(6); shot("2-room")
        XCTAssertTrue(has90(app), "a fresh playroom has 90 dominoes left")
        web.coordinate(withNormalizedOffset: CGVector(dx: 0.766, dy: 0.635))
            .press(forDuration: 0.05, thenDragTo: web.coordinate(withNormalizedOffset: CGVector(dx: 0.757, dy: 0.47)), withVelocity: .slow, thenHoldForDuration: 0.1)
        sleep(3); shot("3-line")
        XCTAssertFalse(has90(app), "drawing a line uses dominoes")
        topple.tap()
        sleep(2); shot("4-run")

        app.terminate()
        app.launchArguments = ["-room", "playroom"]      // not fresh: the line should still be there
        app.launch()
        XCTAssertTrue(topple.waitForExistence(timeout: 60))
        sleep(5); shot("5-back")
        XCTAssertFalse(has90(app), "the build is still there after quitting")
        XCUIDevice.shared.orientation = .landscapeLeft
        sleep(5); shot("6-landscape")
        XCUIDevice.shared.orientation = .portrait
    }
}
