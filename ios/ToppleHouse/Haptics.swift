import CoreHaptics
import UIKit

/// Taps you can feel. A falling domino is a light, crisp click; a target landing is a firm knock with a short tail.
final class Haptics {
    private var engine: CHHapticEngine?
    private var running = false
    private var lastFall = 0.0

    init() {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }
        engine = try? CHHapticEngine()
        engine?.playsHapticsOnly = true            // leaves the game's sound alone
        engine?.isAutoShutdownEnabled = true       // sleeps between runs
        engine?.stoppedHandler = { [weak self] _ in DispatchQueue.main.async { self?.running = false } }
        engine?.resetHandler = { [weak self] in DispatchQueue.main.async { self?.running = false } }
    }

    func play(_ kind: String, ms: Double) {
        guard let engine else { return }
        var events: [CHHapticEvent]
        switch kind {
        case "fall":
            let now = CACurrentMediaTime()
            guard now - lastFall > 0.03 else { return }     // faster than this blurs into a buzz
            lastFall = now
            events = [tap(0.42, 0.7)]
        case "hit":
            events = [tap(1, 0.5), CHHapticEvent(eventType: .hapticContinuous, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.45),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.2)], relativeTime: 0.03, duration: 0.16)]
        default:
            events = [tap(ms < 7 ? 0.4 : ms < 10 ? 0.6 : 0.8, ms < 10 ? 0.8 : 0.5)]
        }
        do {
            if !running { try engine.start(); running = true }
            try engine.makePlayer(with: CHHapticPattern(events: events, parameters: [])).start(atTime: CHHapticTimeImmediate)
        } catch { running = false }
    }

    private func tap(_ intensity: Float, _ sharpness: Float) -> CHHapticEvent {
        CHHapticEvent(eventType: .hapticTransient, parameters: [
            CHHapticEventParameter(parameterID: .hapticIntensity, value: intensity),
            CHHapticEventParameter(parameterID: .hapticSharpness, value: sharpness)], relativeTime: 0)
    }
}
