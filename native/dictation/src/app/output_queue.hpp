#pragma once
#include <condition_variable>
#include <deque>
#include <functional>
#include <memory>
#include <mutex>
#include <thread>

// Runs jobs one at a time, in order, on a background thread.
class OutputQueue {
public:
    OutputQueue() {
        std::thread([state = state_] {
            for (;;) {
                std::unique_lock lock(state->lock);
                state->ready.wait(lock, [&] { return !state->jobs.empty(); });
                auto job = std::move(state->jobs.front());
                state->jobs.pop_front();
                lock.unlock();
                job();
            }
        }).detach();  // ends with the process, which only exits when the app closes
    }
    void push(std::function<void()> job) {
        {
            std::lock_guard guard(state_->lock);
            state_->jobs.push_back(std::move(job));
        }
        state_->ready.notify_one();
    }

private:
    struct State {
        std::mutex lock;
        std::condition_variable ready;
        std::deque<std::function<void()>> jobs;
    };
    std::shared_ptr<State> state_ = std::make_shared<State>();
};
