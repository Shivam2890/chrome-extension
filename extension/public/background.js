console.log('background is running')

chrome.runtime.onMessage.addListener(
    (message, sender, sendResponse) => {
        if (message.type === "SELECTED_TEXT") {
            handleSelectedText(message, sendResponse)
            return true // keep the message channel open for async response
        }
    })

async function handleSelectedText(message, sendResponse) {
    try {
        const storage = await chrome.storage.local.get(["resume"])
        if (!storage || !storage.resume) {
            sendResponse("No resume uploaded")
            return
        }
        await callApi({ resume: storage.resume, jd: message.payload?.jd }, sendResponse)
    } catch (err) {
        console.log(err, 'error in handleSelectedText')
        sendResponse("something went wrong")
    }
}

async function callApi(message, sendResponse) {
    try {
        const body = {
            resumeInBase64: message.resume.content,
            jd: message.jd
        }

        const response = await fetch(`http://localhost:4000/get-ats`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        })

        if (!response.ok) {
            throw new Error(`Server responded with ${response.status}`)
        }

        const res = await response.json()
        let responseData = res.data
        console.log(responseData, 'raw response data')

        if (!responseData) {
            sendResponse("No data returned from server")
            return
        }

        let parsedData = responseData
        if (typeof responseData === 'string') {
            const cleaned = responseData.replace(/```json/gi, '').replace(/```/g, '').trim()
            parsedData = JSON.parse(cleaned)
        }

        if (!parsedData || !parsedData.ats) {
            sendResponse("Could not parse ATS result")
            return
        }

        console.log(parsedData.ats, 'ats result')

        // Save the complete analysis in Chrome Storage
        try {
            await chrome.storage.local.set({
                latestAnalysis: parsedData
            })

            console.log('Analysis saved successfully!')
        } catch (storageError) {
            console.error('Error saving analysis:', storageError)
        }

        // Send the complete response to content.js
        sendResponse(parsedData)
        
    } catch (err) {
        console.log(err, 'err while fetching')
        sendResponse("something went wrong")
    }
}
