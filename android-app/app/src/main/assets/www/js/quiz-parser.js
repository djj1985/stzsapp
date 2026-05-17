(function(global) {
    var SCRIPT_STATUS = {};

    function loadScript(url, callback) {
        if (SCRIPT_STATUS[url] === 'loaded') {
            callback(true);
            return;
        }
        if (SCRIPT_STATUS[url] === 'loading') {
            var waitTimer = setInterval(function() {
                if (SCRIPT_STATUS[url] === 'loaded' || SCRIPT_STATUS[url] === 'error') {
                    clearInterval(waitTimer);
                    callback(SCRIPT_STATUS[url] === 'loaded');
                }
            }, 100);
            return;
        }

        SCRIPT_STATUS[url] = 'loading';
        var script = document.createElement('script');
        var done = false;
        script.src = url;
        script.onload = function() {
            if (done) return;
            done = true;
            SCRIPT_STATUS[url] = 'loaded';
            callback(true);
        };
        script.onerror = function() {
            if (done) return;
            done = true;
            SCRIPT_STATUS[url] = 'error';
            console.error('Failed to load script:', url);
            callback(false);
        };
        document.head.appendChild(script);

        setTimeout(function() {
            if (done) return;
            done = true;
            SCRIPT_STATUS[url] = 'error';
            if (script.parentNode) script.parentNode.removeChild(script);
            console.error('Script load timeout:', url);
            callback(false);
        }, 15000);
    }

    function normalizeAnswer(ans) {
        if (!ans) return '';
        ans = String(ans).toUpperCase().trim();
        if (ans === '√' || ans === '正确' || ans === '对' || ans === 'T') return 'A';
        if (ans === '×' || ans === '错' || ans === '错误' || ans === 'F') return 'B';
        return ans;
    }

    function detectType(text, options, isJudge) {
        if (!text) return '未知';
        if (text.indexOf('多选') >= 0) return '多选题';
        if (text.indexOf('哪些') >= 0 || text.indexOf('至少') >= 0) return '多选题';
        if (isJudge) return '判断题';
        if (text.indexOf('判断') >= 0) return '判断题';
        if (!options || Object.keys(options).length === 0) {
            if (/[（(]\s*[）)]/.test(text)) return '判断题';
            return '未知';
        }
        return '单选题';
    }

    function countInlineOptions(line) {
        var count = 0;
        for (var i = 0; i < line.length; i++) {
            if (/[A-F]/.test(line[i]) && i + 1 < line.length && '.、:：'.indexOf(line[i + 1]) >= 0) count++;
        }
        return count;
    }

    function parseInlineOptions(line, answerPrefix) {
        var options = {};
        var optionPositions = [];

        for (var i = 0; i < line.length; i++) {
            if (/[A-F]/.test(line[i]) && i + 1 < line.length && '.、:：'.indexOf(line[i + 1]) >= 0) {
                optionPositions.push({ index: i, letter: line[i] });
            }
        }

        if (optionPositions.length === 0) {
            return { body: line, options: {}, answer: answerPrefix || '' };
        }

        var body = line.substring(0, optionPositions[0].index).trim();
        for (var j = 0; j < optionPositions.length; j++) {
            var pos = optionPositions[j];
            var start = pos.index + 2;
            var end = j + 1 < optionPositions.length ? optionPositions[j + 1].index : line.length;
            var optText = line.substring(start, end).trim();
            if (optText) options[pos.letter] = optText;
        }

        var answer = answerPrefix || '';
        var parensMatch = body.match(/[（(]([A-Da-d√× ×]+)[）)]/);
        if (parensMatch && !answer) {
            answer = normalizeAnswer(parensMatch[1].replace(/\s/g, ''));
            body = body.replace(/[（(][A-Da-d√× ×]+[）)]/g, '（ ）');
        }

        return { body: body.replace(/\s+/g, ' ').trim(), options: options, answer: answer };
    }

    function parseBlock(raw, answerPrefix, isJudge) {
        var lines = raw.split('\n');
        var question = '';
        var options = {};
        var answer = (answerPrefix || '').replace(/^[\s（()]+$/, '');
        var analysis = '';
        var firstLine = lines[0] ? lines[0].trim() : '';

        if (countInlineOptions(firstLine) >= 2) {
            var parsed = parseInlineOptions(firstLine, answerPrefix);
            question = parsed.body;
            options = parsed.options;
            answer = parsed.answer;
            for (var i = 1; i < lines.length; i++) {
                var line = lines[i].trim();
                if (!line) continue;
                var answerMatch = line.match(/^答案\s*[:：=\s]\s*([A-D√×]+)/);
                if (answerMatch && !answer) answer = normalizeAnswer(answerMatch[1]);
                var analysisMatch = line.match(/^解析\s*[:：=\s]\s*(.*)/);
                if (analysisMatch) analysis = analysisMatch[1].trim();
            }
        } else {
            for (var j = 0; j < lines.length; j++) {
                var row = lines[j].trim();
                if (!row || /^答案\s*$/.test(row)) continue;
                var optMatch = row.match(/^([A-F])[.、]\s*(.*)/);
                if (optMatch) {
                    options[optMatch[1]] = optMatch[2].trim();
                    continue;
                }
                var ansMatch = row.match(/^(?:答案|正确答案)\s*[:：=\s]\s*([A-D√×]+)/);
                if (ansMatch) {
                    if (!answer) answer = normalizeAnswer(ansMatch[1]);
                    continue;
                }
                var anaMatch = row.match(/^(?:解析|答案解析)\s*[:：=\s]\s*(.*)/);
                if (anaMatch) {
                    analysis = anaMatch[1].trim();
                    continue;
                }
                question += (question ? ' ' : '') + row;
            }
        }

        if (!answer) {
            var bodyAnswerMatch = question.match(/[（(]([A-Da-d√× ×]+)[）)]/);
            if (bodyAnswerMatch) {
                answer = normalizeAnswer(bodyAnswerMatch[1].replace(/\s/g, ''));
                question = question.replace(/[（(][A-Da-d√× ×]+[）)]/g, '（ ）');
            }
        }

        question = question.replace(/\s+/g, ' ').trim();
        return {
            question: question,
            options: options,
            correct: answer,
            type: detectType(question, options, isJudge),
            analysis: analysis
        };
    }

    function extractQuestions(text) {
        var questions = [];
        var questionMap = {};
        var lines = String(text || '').replace(/\r\n/g, '\n').replace(/\t/g, ' ').split('\n');
        var blocks = [];
        var currentBlock = null;

        for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (!line) continue;
            if (line.indexOf('|') === 0) continue;
            if (/^-[-○]+$/.test(line)) continue;
            if (/^第 ?[一二三四五六七八九十]+[题部分章]/.test(line)) continue;
            if (/^[一二三四五六七八九十]+[、.]\s*[填空选择判断问答综合]/.test(line)) continue;
            if (/^---/.test(line)) continue;
            if (/^考试日期|^姓名|^单位|^职名/.test(line)) continue;

            var leadingAns = '';
            var cleanLine = line;
            var leadingParenMatch = line.match(/^[（(]([A-Da-d√× ×]*)[）)]\s*/);
            if (leadingParenMatch) {
                leadingAns = leadingParenMatch[1].replace(/\s/g, '').toUpperCase();
                cleanLine = line.substring(leadingParenMatch[0].length);
            }

            var qMatch = cleanLine.match(/^(\d+)[.、]\s*(.*)/);
            if (qMatch) {
                if (currentBlock) blocks.push(currentBlock);
                currentBlock = {
                    number: parseInt(qMatch[1], 10),
                    answerPrefix: leadingAns,
                    content: qMatch[2] || '',
                    isJudge: leadingParenMatch !== null
                };
            } else if (currentBlock) {
                currentBlock.content += '\n' + line;
            }
        }
        if (currentBlock) blocks.push(currentBlock);

        for (var bi = 0; bi < blocks.length; bi++) {
            var block = blocks[bi];
            var result = parseBlock(block.content, block.answerPrefix, block.isJudge);
            if (!result || !result.question || result.question.length < 3 || result.type === '未知') continue;
            var normBody = result.question.replace(/[（(][ ）]*[）)]/g, '').replace(/\s+/g, ' ').substring(0, 60);
            if (questionMap[normBody]) {
                var existing = questionMap[normBody];
                if (result.correct && !existing.correct) existing.correct = result.correct;
                if (Object.keys(result.options).length > Object.keys(existing.options).length) existing.options = result.options;
                if (result.question.length > existing.question.length) existing.question = result.question;
            } else {
                questionMap[normBody] = {
                    id: Date.now() + Math.random() + bi,
                    type: result.type,
                    question: result.question,
                    options: result.options,
                    correct: result.correct,
                    analysis: result.analysis || ''
                };
            }
        }

        for (var key in questionMap) {
            var q = questionMap[key];
            if ((q.type === '单选题' || q.type === '多选题') && Object.keys(q.options).length > 0) {
                questions.push(q);
            } else if (q.type === '判断题') {
                q.options = { A: '正确', B: '错误' };
                questions.push(q);
            }
        }
        return questions;
    }

    function parseCSVLines(lines) {
        var questions = [];
        var headers = lines[0].split(',');
        var headerMap = {};
        for (var i = 0; i < headers.length; i++) {
            var cell = headers[i].trim();
            if (cell.indexOf('题型') === 0 || cell.indexOf('题目类型') === 0) headerMap.type = i;
            else if (cell.indexOf('题干') === 0 || cell.indexOf('题目') === 0 || cell.indexOf('试题') === 0) headerMap.question = i;
            else if (/^选项\s*([A-Ea-e])$/.test(cell)) headerMap['option' + cell.match(/^选项\s*([A-Ea-e])$/)[1].toUpperCase()] = i;
            else if (cell.indexOf('答案') === 0 || cell.indexOf('正确') === 0 || cell.indexOf('标准') === 0) headerMap.answer = i;
            else if (cell.indexOf('解析') === 0 || cell.indexOf('解释') === 0) headerMap.analysis = i;
        }

        for (var rowIndex = 1; rowIndex < lines.length; rowIndex++) {
            var row = lines[rowIndex].split(',');
            if (row.length < 3) continue;
            var qText = headerMap.question !== undefined && row[headerMap.question] ? row[headerMap.question].trim() : '';
            var qType = headerMap.type !== undefined && row[headerMap.type] ? row[headerMap.type].trim() : '';
            if (!qText) continue;
            var q = {
                id: Date.now() + Math.random(),
                type: qType || '单选题',
                question: qText.replace(/^(单选题|多选题|判断题|[一二三四五六七八九十]+[、.])\s*/, ''),
                options: {},
                correct: '',
                analysis: ''
            };
            ['A', 'B', 'C', 'D'].forEach(function(letter) {
                var key = 'option' + letter;
                if (headerMap[key] !== undefined && row[headerMap[key]]) q.options[letter] = row[headerMap[key]].trim();
            });
            if (headerMap.answer !== undefined && row[headerMap.answer]) {
                var ansCell = row[headerMap.answer].trim();
                var ansMatch = ansCell.match(/^(?:答案|正确答案|标准答案)?\s*[:：=\s]*([A-D√×]+)/i);
                if (ansMatch) q.correct = normalizeAnswer(ansMatch[1]);
                else if (/^[A-D√×]{1,4}$/.test(ansCell)) q.correct = normalizeAnswer(ansCell);
            }
            if (headerMap.analysis !== undefined && row[headerMap.analysis]) q.analysis = row[headerMap.analysis].trim();
            if (q.question && q.correct && (Object.keys(q.options).length > 0 || q.type === '判断题')) {
                if (q.type === '判断题') q.options = { A: '正确', B: '错误' };
                questions.push(q);
            }
        }
        return questions;
    }

    function parseXLSXStructured(workbook) {
        var questions = [];
        for (var s = 0; s < workbook.SheetNames.length; s++) {
            var sheet = workbook.Sheets[workbook.SheetNames[s]];
            var rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
            var headerMap = {};
            var dataStartRow = 0;
            if (rows.length > 0) {
                var firstRow = rows[0];
                for (var col = 0; col < firstRow.length; col++) {
                    var cell = String(firstRow[col] || '').trim();
                    if (cell.indexOf('题型') === 0 || cell.indexOf('题目类型') === 0) headerMap.type = col;
                    else if (cell.indexOf('题干') === 0 || cell.indexOf('题目') === 0 || cell.indexOf('试题') === 0) headerMap.question = col;
                    else if (/^选项\s*([A-Ea-e])$/.test(cell)) headerMap['option' + cell.match(/^选项\s*([A-Ea-e])$/)[1].toUpperCase()] = col;
                    else if (cell.indexOf('答案') === 0 || cell.indexOf('正确') === 0 || cell.indexOf('标准') === 0) headerMap.answer = col;
                    else if (cell.indexOf('解析') === 0 || cell.indexOf('解释') === 0) headerMap.analysis = col;
                }
                if (Object.keys(headerMap).length >= 2) dataStartRow = 1;
            }

            for (var i = dataStartRow; i < rows.length; i++) {
                var row = rows[i];
                if (!row || row.length === 0) continue;
                var qType = '';
                var qText = '';
                if (headerMap.question !== undefined && row[headerMap.question]) {
                    qText = String(row[headerMap.question]).trim();
                } else if (headerMap.type !== undefined && row[headerMap.type]) {
                    qType = String(row[headerMap.type]).trim();
                    if (row[headerMap.type + 1]) qText = String(row[headerMap.type + 1]).trim();
                } else {
                    qText = String(row[0] || '').trim();
                }
                if (!qText) continue;

                var q = {
                    id: Date.now() + Math.random(),
                    type: qType || '单选题',
                    question: qText.replace(/^(单选题|多选题|判断题|[一二三四五六七八九十]+[、.])\s*/, ''),
                    options: {},
                    correct: '',
                    analysis: ''
                };
                ['A', 'B', 'C', 'D'].forEach(function(letter) {
                    var key = 'option' + letter;
                    if (headerMap[key] !== undefined && row[headerMap[key]]) {
                        var value = String(row[headerMap[key]]).trim().replace(/^[A-Ea-e][.、:\s]*/, '');
                        if (value) q.options[letter] = value;
                    }
                });
                if (headerMap.answer !== undefined && row[headerMap.answer]) {
                    var answerCell = String(row[headerMap.answer]).trim();
                    var answerMatch = answerCell.match(/^(?:答案|正确答案|标准答案)?\s*[:：=\s]*([A-D√×]+)/i);
                    if (answerMatch) q.correct = normalizeAnswer(answerMatch[1]);
                    else if (/^[A-D√×]{1,4}$/.test(answerCell)) q.correct = normalizeAnswer(answerCell);
                }
                if (headerMap.analysis !== undefined && row[headerMap.analysis]) q.analysis = String(row[headerMap.analysis]).trim();
                if (q.question && q.correct && (Object.keys(q.options).length > 0 || q.type === '判断题')) {
                    if (q.type === '判断题') q.options = { A: '正确', B: '错误' };
                    questions.push(q);
                }
            }
        }
        return questions;
    }

    function parseText(text, callback) {
        callback(extractQuestions(text));
    }

    function parsePDF(file, callback) {
        loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', function(ok) {
            if (!ok || typeof pdfjsLib === 'undefined') {
                callback([]);
                return;
            }
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            var reader = new FileReader();
            reader.onload = function(e) {
                try {
                    var typedarray = new Uint8Array(e.target.result);
                    pdfjsLib.getDocument(typedarray).promise.then(function(pdf) {
                        var tasks = [];
                        for (var i = 1; i <= pdf.numPages; i++) {
                            tasks.push(
                                pdf.getPage(i).then(function(page) {
                                    return page.getTextContent().then(function(content) {
                                        return content.items.map(function(item) { return item.str; }).join(' ');
                                    });
                                })
                            );
                        }
                        Promise.all(tasks).then(function(parts) {
                            callback(extractQuestions(parts.join('\n')));
                        }).catch(function(err) {
                            console.error('PDF parse error:', err);
                            callback([]);
                        });
                    }).catch(function(err) {
                        console.error('PDF load error:', err);
                        callback([]);
                    });
                } catch (err) {
                    console.error('PDF reader error:', err);
                    callback([]);
                }
            };
            reader.onerror = function() { callback([]); };
            reader.readAsArrayBuffer(file);
        });
    }

    function parseDOC(file, callback) {
        callback([]);
    }

    function parseDOCX(file, callback) {
        loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js', function(ok) {
            if (!ok || typeof mammoth === 'undefined') {
                callback([]);
                return;
            }
            var reader = new FileReader();
            reader.onload = function(e) {
                mammoth.extractRawText({ arrayBuffer: e.target.result }).then(function(result) {
                    var text = result.value || '';
                    var lines = text.split('\n').map(function(line) { return line.trim(); }).filter(Boolean);
                    if (lines.length > 0 && lines[0].indexOf(',') >= 0 && lines[0].indexOf('题型') >= 0) {
                        callback(parseCSVLines(lines));
                        return;
                    }
                    callback(extractQuestions(text));
                }).catch(function(err) {
                    console.error('DOCX parse error:', err);
                    callback([]);
                });
            };
            reader.onerror = function() { callback([]); };
            reader.readAsArrayBuffer(file);
        });
    }

    function parseXLSX(file, callback) {
        loadScript('https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js', function(ok) {
            if (!ok || typeof XLSX === 'undefined') {
                callback([]);
                return;
            }
            var reader = new FileReader();
            reader.onload = function(e) {
                try {
                    var workbook = XLSX.read(e.target.result, { type: 'array' });
                    var structured = parseXLSXStructured(workbook);
                    if (structured.length > 0) {
                        callback(structured);
                        return;
                    }
                    var allText = '';
                    for (var i = 0; i < workbook.SheetNames.length; i++) {
                        allText += XLSX.utils.sheet_to_text(workbook.Sheets[workbook.SheetNames[i]]) + '\n';
                    }
                    callback(extractQuestions(allText));
                } catch (err) {
                    console.error('XLSX parse error:', err);
                    callback([]);
                }
            };
            reader.onerror = function() { callback([]); };
            reader.readAsArrayBuffer(file);
        });
    }

    function parseImage(file, callback, hooks) {
        loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js', function(ok) {
            if (!ok || typeof Tesseract === 'undefined') {
                callback([]);
                return;
            }
            Tesseract.recognize(file, 'chi_sim+eng', {
                logger: function(message) {
                    if (hooks && hooks.onProgress) hooks.onProgress(message);
                }
            }).then(function(result) {
                callback(extractQuestions(result.data.text));
            }).catch(function(err) {
                console.error('OCR error:', err);
                callback([]);
            });
        });
    }

    function parsePPTX(file, callback) {
        loadScript('https://cdn.jsdelivr.net/npm/pptx2json@0.1.3/dist/pptx2json.min.js', function(ok) {
            var reader = new FileReader();
            reader.onload = function(e) {
                if (!ok || typeof Pptx2json === 'undefined') {
                    callback(extractQuestions(new TextDecoder('utf-8', { fatal: false }).decode(e.target.result)));
                    return;
                }
                try {
                    var pptx = new Pptx2json();
                    pptx.load(e.target.result);
                    var slides = pptx.parse();
                    var text = '';
                    for (var i = 0; i < slides.length; i++) {
                        if (!slides[i].texts) continue;
                        for (var j = 0; j < slides[i].texts.length; j++) text += slides[i].texts[j] + ' ';
                    }
                    callback(extractQuestions(text));
                } catch (err) {
                    console.error('PPTX parse error:', err);
                    callback(extractQuestions(new TextDecoder('utf-8', { fatal: false }).decode(e.target.result)));
                }
            };
            reader.onerror = function() { callback([]); };
            reader.readAsArrayBuffer(file);
        });
    }

    function parseFile(fileObj, callback, hooks) {
        var file = fileObj.file;
        var ext = fileObj.ext;
        if (ext === 'txt') return parseTextFromFile(file, callback);
        if (ext === 'pdf') return parsePDF(file, callback);
        if (ext === 'docx') return parseDOCX(file, callback);
        if (ext === 'doc') return parseDOC(file, callback);
        if (ext === 'xls' || ext === 'xlsx') return parseXLSX(file, callback);
        if (ext === 'jpg' || ext === 'jpeg' || ext === 'png' || ext === 'bmp') return parseImage(file, callback, hooks);
        if (ext === 'pptx') return parsePPTX(file, callback);
        callback([]);
    }

    function parseTextFromFile(file, callback) {
        var reader = new FileReader();
        reader.onload = function(e) { parseText(e.target.result, callback); };
        reader.onerror = function() { callback([]); };
        reader.readAsText(file);
    }

    function parseAllFiles(files, done, hooks) {
        var allQuestions = [];
        var pending = files.length;
        if (!pending) {
            done([]);
            return;
        }
        for (var i = 0; i < files.length; i++) {
            (function(index) {
                if (hooks && hooks.onFileStart) hooks.onFileStart(index, files[index]);
                var finished = false;
                var timeout = setTimeout(function() {
                    if (finished) return;
                    finished = true;
                    if (hooks && hooks.onFileDone) hooks.onFileDone(index, [], new Error('timeout'));
                    pending--;
                    if (pending === 0) done(allQuestions);
                }, 60000);

                parseFile(files[index], function(questions) {
                    if (finished) return;
                    finished = true;
                    clearTimeout(timeout);
                    if (questions.length > 0) allQuestions = allQuestions.concat(questions);
                    if (hooks && hooks.onFileDone) hooks.onFileDone(index, questions, null);
                    pending--;
                    if (pending === 0) done(allQuestions);
                }, hooks);
            })(i);
        }
    }

    global.QuizParser = {
        extractQuestions: extractQuestions,
        normalizeAnswer: normalizeAnswer,
        detectType: detectType,
        parseAllFiles: parseAllFiles,
        parseFile: parseFile,
        parseText: parseText,
        parseDOCX: parseDOCX,
        parseXLSX: parseXLSX,
        parsePPTX: parsePPTX,
        parseImage: parseImage,
        loadScript: loadScript
    };
})(window);
