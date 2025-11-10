document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageEl = document.getElementById("message");

  function showMessage(text, type = "info") {
    messageEl.textContent = text;
    messageEl.className = `message ${type}`;
    setTimeout(() => {
      messageEl.classList.add("hidden");
    }, 4000);
    messageEl.classList.remove("hidden");
  }

  async function unregisterParticipant(activity, email) {
    const url = `/activities/${encodeURIComponent(activity)}/unregister?email=${encodeURIComponent(email)}`;
    try {
      const res = await fetch(url, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = body.detail || body.message || res.statusText;
        throw new Error(detail);
      }
      return body;
    } catch (err) {
      throw new Error(err.message || "Failed to unregister participant");
    }
  }

  function createParticipantsSection(participants = [], activityName) {
    const wrapper = document.createElement("div");
    wrapper.className = "participants";

    const title = document.createElement("h5");
    title.textContent = `Participants (${participants.length})`;
    wrapper.appendChild(title);

    if (!participants.length) {
      const empty = document.createElement("div");
      empty.className = "participants-empty";
      empty.textContent = "No participants yet.";
      wrapper.appendChild(empty);
      return wrapper;
    }

    const ul = document.createElement("ul");
    ul.className = "participants-list";
    participants.forEach(email => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${email}</span><span class="delete-icon" title="Unregister participant">✕</span>`;
      
      // Add click handler for the delete icon
      const deleteIcon = li.querySelector('.delete-icon');
      deleteIcon.addEventListener('click', async () => {
        try {
          await unregisterParticipant(activityName, email);
          
          // Update UI
          li.remove();
          
          // Update participant count
          const numParticipants = ul.children.length;
          title.textContent = `Participants (${numParticipants})`;
          
          // Update capacity display
          const capacityP = document.querySelector(`.activity-card[data-activity-name="${CSS.escape(activityName)}"] p:nth-of-type(3)`);
          if (capacityP) {
            const m = capacityP.textContent.match(/Capacity:\s*(\d+)\s*\/\s*(\d+)/);
            if (m) {
              const cur = parseInt(m[1], 10) - 1;
              const max = parseInt(m[2], 10);
              capacityP.textContent = `Capacity: ${cur} / ${max}`;
            }
          }

          // Show empty state if no participants left
          if (numParticipants === 0) {
            const empty = document.createElement("div");
            empty.className = "participants-empty";
            empty.textContent = "No participants yet.";
            ul.replaceWith(empty);
          }

          showMessage(`Unregistered ${email} from ${activityName}`, "success");
        } catch (err) {
          showMessage(err.message, "error");
        }
      });
      
      ul.appendChild(li);
    });
    wrapper.appendChild(ul);
    return wrapper;
  }

  function buildActivityCard(name, data) {
    const card = document.createElement("div");
    card.className = "activity-card";
    card.dataset.activityName = name;

    const h4 = document.createElement("h4");
    h4.textContent = name;
    card.appendChild(h4);

    const desc = document.createElement("p");
    desc.textContent = data.description;
    card.appendChild(desc);

    const schedule = document.createElement("p");
    schedule.textContent = `Schedule: ${data.schedule}`;
    card.appendChild(schedule);

    const capacity = document.createElement("p");
    capacity.textContent = `Capacity: ${data.participants.length} / ${data.max_participants}`;
    card.appendChild(capacity);

    const participantsSection = createParticipantsSection(data.participants, name);
    card.appendChild(participantsSection);

    return card;
  }

  function findParticipantsListElement(activityName) {
    // locate the card and then the .participants-list or .participants-empty
    const selector = `.activity-card[data-activity-name="${CSS.escape(activityName)}"]`;
    const card = document.querySelector(selector);
    if (!card) return null;
    const list = card.querySelector(".participants-list");
    const empty = card.querySelector(".participants-empty");
    return { list, empty, card };
  }

  // Load activities and render
  fetch("/activities")
    .then(res => {
      if (!res.ok) throw new Error("Failed to load activities");
      return res.json();
    })
    .then(data => {
      activitiesList.innerHTML = "";
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

      Object.entries(data).forEach(([name, info]) => {
        const card = buildActivityCard(name, info);
        activitiesList.appendChild(card);

        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    })
    .catch(err => {
      activitiesList.innerHTML = `<p class="error">Could not load activities: ${err.message}</p>`;
    });

  // Handle signup form
  signupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    const activity = activitySelect.value;
    if (!email || !activity) {
      showMessage("Please provide an email and select an activity.", "error");
      return;
    }

    const url = `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`;
    fetch(url, { method: "POST" })
      .then(async res => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          const detail = body.detail || body.message || res.statusText;
          throw new Error(detail);
        }
        // success
        // update UI: append participant to the card list
        const found = findParticipantsListElement(activity);
        if (found) {
          if (found.empty) {
            // replace empty state with a list
            const ul = document.createElement("ul");
            ul.className = "participants-list";
            const li = document.createElement("li");
            li.innerHTML = `<span>${email}</span><span class="delete-icon" title="Unregister participant">✕</span>`;
            
            // Add click handler for the delete icon
            const deleteIcon = li.querySelector('.delete-icon');
            deleteIcon.addEventListener('click', async () => {
              try {
                await unregisterParticipant(activity, email);
                li.remove();
                
                // Update participant count and potentially restore empty state
                const numParticipants = ul.children.length;
                const title = document.querySelector(`.activity-card[data-activity-name="${CSS.escape(activity)}"] .participants h5`);
                if (title) {
                  title.textContent = `Participants (${numParticipants})`;
                }
                
                // Update capacity display
                const capacityP = document.querySelector(`.activity-card[data-activity-name="${CSS.escape(activity)}"] p:nth-of-type(3)`);
                if (capacityP) {
                  const m = capacityP.textContent.match(/Capacity:\s*(\d+)\s*\/\s*(\d+)/);
                  if (m) {
                    const cur = parseInt(m[1], 10) - 1;
                    const max = parseInt(m[2], 10);
                    capacityP.textContent = `Capacity: ${cur} / ${max}`;
                  }
                }

                if (numParticipants === 0) {
                  const empty = document.createElement("div");
                  empty.className = "participants-empty";
                  empty.textContent = "No participants yet.";
                  ul.replaceWith(empty);
                }

                showMessage(`Unregistered ${email} from ${activity}`, "success");
              } catch (err) {
                showMessage(err.message, "error");
              }
            });
            
            ul.appendChild(li);
            found.empty.replaceWith(ul);
          } else if (found.list) {
            const li = document.createElement("li");
            li.innerHTML = `<span>${email}</span><span class="delete-icon" title="Unregister participant">✕</span>`;
            
            // Add click handler for the delete icon
            const deleteIcon = li.querySelector('.delete-icon');
            deleteIcon.addEventListener('click', async () => {
              try {
                await unregisterParticipant(activity, email);
                li.remove();
                
                // Update participant count and potentially restore empty state
                const numParticipants = found.list.children.length;
                const title = document.querySelector(`.activity-card[data-activity-name="${CSS.escape(activity)}"] .participants h5`);
                if (title) {
                  title.textContent = `Participants (${numParticipants})`;
                }
                
                // Update capacity display
                const capacityP = document.querySelector(`.activity-card[data-activity-name="${CSS.escape(activity)}"] p:nth-of-type(3)`);
                if (capacityP) {
                  const m = capacityP.textContent.match(/Capacity:\s*(\d+)\s*\/\s*(\d+)/);
                  if (m) {
                    const cur = parseInt(m[1], 10) - 1;
                    const max = parseInt(m[2], 10);
                    capacityP.textContent = `Capacity: ${cur} / ${max}`;
                  }
                }

                if (numParticipants === 0) {
                  const empty = document.createElement("div");
                  empty.className = "participants-empty";
                  empty.textContent = "No participants yet.";
                  found.list.replaceWith(empty);
                }

                showMessage(`Unregistered ${email} from ${activity}`, "success");
              } catch (err) {
                showMessage(err.message, "error");
              }
            });
            
            found.list.appendChild(li);
          }
          // update count in the title
          const title = document.querySelector(`.activity-card[data-activity-name="${CSS.escape(activity)}"] .participants h5`);
          if (title) {
            const current = title.textContent.match(/\d+/);
            const next = current ? parseInt(current[0], 10) + 1 : null;
            title.textContent = next ? `Participants (${next})` : title.textContent;
          }
          // update capacity display
          const capacityP = document.querySelector(`.activity-card[data-activity-name="${CSS.escape(activity)}"] p:nth-of-type(3)`);
          if (capacityP) {
            // simple update: increase current count
            const m = capacityP.textContent.match(/Capacity:\s*(\d+)\s*\/\s*(\d+)/);
            if (m) {
              const cur = parseInt(m[1], 10) + 1;
              const max = parseInt(m[2], 10);
              capacityP.textContent = `Capacity: ${cur} / ${max}`;
            }
          }
        }
        showMessage(body.message || `Signed up ${email} for ${activity}`, "success");
        signupForm.reset();
      })
      .catch(err => {
        showMessage(err.message || "Signup failed", "error");
      });
  });
});
