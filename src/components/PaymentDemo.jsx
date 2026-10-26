
import { useState } from "react";
import "./PaymentDemo.css";

const DEMO_AMOUNT = 500;

export default function PaymentDemo() {
  const [screen, setScreen] = useState("details");

  function resetDemo() {
    setScreen("details");
  }

  return (
    <section className="payment-demo" id="application-payment">
      <div className="payment-demo-card">
        <div className="payment-demo-brand">
          <span className="payment-demo-logo">U</span>
          <div>
            <p className="payment-demo-brand-name">UniGlobe</p>
            <p className="payment-demo-brand-caption">
              Explore Universities. Discover Possibilities.
            </p>
          </div>
        </div>

        {screen === "details" && (
          <>
            <div className="payment-demo-label">DEMO PAYMENT</div>

            <h2>Application Assistance</h2>
            <p className="payment-demo-description">
              Demonstration of the application assistance payment flow.
            </p>

            <div className="payment-demo-summary">
              <span>Application assistance fee</span>
              <strong>₹{DEMO_AMOUNT}</strong>
            </div>

            <div className="payment-demo-total">
              <span>Total payable (demo)</span>
              <strong>₹{DEMO_AMOUNT}</strong>
            </div>

            <button
              className="payment-demo-button"
              onClick={() => setScreen("checkout")}
            >
              Pay Now · ₹{DEMO_AMOUNT}
            </button>

            <p className="payment-demo-disclaimer">
              Demo only. No real payment will be made.
            </p>
          </>
        )}

        {screen === "checkout" && (
          <>
            <button
              className="payment-demo-back"
              onClick={() => setScreen("details")}
            >
              ← Back to summary
            </button>

            <div className="payment-demo-label">SIMULATED CHECKOUT</div>
            <h2>Complete your demo</h2>
            <p className="payment-demo-description">
              Choose an outcome to demonstrate how UniGlobe handles a payment
              response. These buttons do not contact a payment provider.
            </p>

            <div className="payment-demo-total">
              <span>Demo amount</span>
              <strong>₹{DEMO_AMOUNT}</strong>
            </div>

            <button
              className="payment-demo-button"
              onClick={() => setScreen("success")}
            >
              Simulate Successful Payment
            </button>

            <button
              className="payment-demo-button payment-demo-button-secondary"
              onClick={() => setScreen("failure")}
            >
              Simulate Failed Payment
            </button>

            <p className="payment-demo-disclaimer">
              This is a simulated result, not a verified transaction.
            </p>
          </>
        )}

        {screen === "success" && (
          <div className="payment-demo-result">
            <div className="payment-demo-result-icon payment-demo-success-icon">
              ✓
            </div>
            <div className="payment-demo-label">DEMO RESULT</div>
            <h2>Payment Successful!</h2>
            <p className="payment-demo-description">
              The successful-payment screen is working as expected.
            </p>

            <div className="payment-demo-receipt">
              <div>
                <span>Service</span>
                <strong>Application Assistance</strong>
              </div>
              <div>
                <span>Demo amount</span>
                <strong>₹{DEMO_AMOUNT}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong className="payment-demo-status-success">
                  Simulated success
                </strong>
              </div>
            </div>

            <button className="payment-demo-button" onClick={resetDemo}>
              Try Again
            </button>
          </div>
        )}

        {screen === "failure" && (
          <div className="payment-demo-result">
            <div className="payment-demo-result-icon payment-demo-failure-icon">
              ×
            </div>
            <div className="payment-demo-label">DEMO RESULT</div>
            <h2>Payment Failed</h2>
            <p className="payment-demo-description">
              This is a simulated failure. No money was charged.
            </p>

            <div className="payment-demo-receipt">
              <div>
                <span>Service</span>
                <strong>Application Assistance</strong>
              </div>
              <div>
                <span>Demo amount</span>
                <strong>₹{DEMO_AMOUNT}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong className="payment-demo-status-failure">
                  Simulated failure
                </strong>
              </div>
            </div>

            <button className="payment-demo-button" onClick={resetDemo}>
              Try Again
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
