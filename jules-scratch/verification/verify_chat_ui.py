import re
from playwright.sync_api import sync_playwright, Page, expect

def run(playwright):
    browser = playwright.chromium.launch(headless=True)
    context = browser.new_context()
    page = context.new_page()

    try:
        # 1. Navigate to the app
        page.goto("http://localhost:3010", timeout=60000)

        # 2. Log in using WebAuthn
        # Click the WebAuthn button directly
        webauthn_button = page.get_by_role("button", name="S'identifier avec WebAuthn")
        expect(webauthn_button).to_be_visible(timeout=10000)
        webauthn_button.click()

        # Wait for navigation to the chat layout
        expect(page.locator(".chat-layout")).to_be_visible(timeout=10000)

        # 3. Select a conversation
        conversation_list = page.locator(".conversation-item")
        expect(conversation_list.first).to_be_visible()
        conversation_list.first.click()

        # 4. Wait for the chat window to appear
        chat_window = page.locator(".chat-window")
        expect(chat_window).to_be_visible()

        # 5. Take a screenshot
        page.screenshot(path="jules-scratch/verification/chat_ui_verification.png")

    except Exception as e:
        print(f"An error occurred: {e}")
        # Save a screenshot on error to help debugging
        page.screenshot(path="jules-scratch/verification/error.png")
    finally:
        browser.close()

with sync_playwright() as playwright:
    run(playwright)
